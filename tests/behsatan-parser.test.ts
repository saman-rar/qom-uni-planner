import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  mapBehsatanRowsToCourses,
  parseBehsatanCoursesResponse,
} from '../lib/behsatan/course-parser.ts';
import { getCourseBaseCode } from '../lib/course.ts';

const struc = JSON.stringify({
  Cols: [
    { Name: 'CourseCode', Caption: 'کد درس' },
    { Name: 'CourseName', Caption: 'نام درس' },
    { Name: 'Professor', Caption: 'استاد' },
    { Name: 'Units', Caption: 'واحد' },
    { Name: 'Capacity', Caption: 'ظرفیت' },
    { Name: 'Enrolled', Caption: 'ثبت نام' },
    { Name: 'Faculty', Caption: 'دانشکده' },
    { Name: 'Department', Caption: 'گروه آموزشی' },
    { Name: 'GroupNo', Caption: 'شماره گروه' },
    { Name: 'Day', Caption: 'روز' },
    { Name: 'Time', Caption: 'ساعت' },
    { Name: 'Exam', Caption: 'امتحان' },
  ],
});

test('parses Behsatan grid XML using struc column names', () => {
  const xml =
    '<Root>' +
    '<row F1="401112" F2="پایگاه داده‌ها" F3="دکتر مهدی حسینی" F4="3" F5="30" F6="24" F7="مهندسی و فناوری" F8="مهندسی کامپیوتر" F9="01" F10="شنبه" F11="13:30-15:00" F12="1405/10/21 09:00" />' +
    '<row F1="401221" F2="تحلیل و طراحی سیستم‌ها" F3="دکتر نرگس علیزاده" F4="3" F5="25" F6="18" F7="مهندسی و فناوری" F8="مهندسی کامپیوتر" F9="02" F10="سه‌شنبه" F11="15:00 تا 16:30" F12="1405/10/23 11:00" />' +
    '</Root>';

  const result = parseBehsatanCoursesResponse({ rset: { grd: [{ xml, struc }] } });
  assert.equal(result.recognized, true);
  assert.equal(result.courses.length, 2);
  assert.equal(result.courses[0].id, '401112-01');
  assert.equal(result.courses[0].capacity, '24 از 30');
  assert.equal(result.courses[0].day, 0);
  assert.equal(result.courses[0].start, 13.5);
  assert.equal(result.courses[0].end, 15);
  assert.equal(result.courses[0].exam, '1405/10/21 — 09:00');
  assert.equal(result.courses[1].day, 3);
  assert.equal(result.courses[1].end, 16.5);
});

test('parses Persian HTML table report with separate exam date/time columns', () => {
  const html = `<table><tr><th>کد درس</th><th>نام درس</th><th>استاد</th><th>تعداد واحد</th><th>ظرفیت</th><th>تعداد ثبت نام</th><th>روز</th><th>ساعت</th><th>تاریخ امتحان</th><th>ساعت امتحان</th><th>دانشکده</th><th>رشته تحصیلی</th><th>شماره گروه</th></tr>
<tr><td>۲۱۱۰۱۰</td><td>انقلاب اسلامی ایران</td><td>کاظمی میرعلی</td><td>۲</td><td>۳۵</td><td>۲۷</td><td>دوشنبه</td><td>۱۳:۰۰ الی ۱۵:۰۰</td><td>۱۴۰۵/۱۰/۱۹</td><td>۰۹:۰۰</td><td>ادبیات و علوم انسانی</td><td>مهندسی کامپیوتر</td><td>۰۱</td></tr></table>`;

  const result = parseBehsatanCoursesResponse({ outpar: { Report: html } });
  assert.equal(result.recognized, true);
  assert.equal(result.courses.length, 1);
  assert.equal(result.courses[0].code, '211010-01');
  assert.equal(result.courses[0].units, 2);
  assert.equal(result.courses[0].capacity, '27 از 35');
  assert.equal(result.courses[0].day, 2);
  assert.equal(result.courses[0].exam, '1405/10/19 — 09:00');
});

test('parses JSON rows and deduplicates by stable identifier', () => {
  const rows = [
    {
      CourseCode: '311006',
      GroupNo: '03',
      CourseTitle: 'زبان تخصصی',
      Professor: 'وحیده اصل‌منتظری',
      Credits: '2',
      Day: 'چهارشنبه',
      ClassTime: '09:00-11:00',
    },
    {
      CourseCode: '311006',
      GroupNo: '03',
      CourseTitle: 'زبان تخصصی',
      Professor: 'وحیده اصل‌منتظری',
      Credits: '2',
      Day: 'چهارشنبه',
      ClassTime: '09:00-11:00',
    },
  ];

  const result = parseBehsatanCoursesResponse({
    outpar: { JsonData: JSON.stringify(rows) },
  });
  assert.equal(result.courses.length, 1);
  assert.equal(result.courses[0].code, '311006-03');
  assert.equal(result.courses[0].day, 4);

  const mapped = mapBehsatanRowsToCourses([
    { CourseCode: '1', GroupNo: '01', CourseName: 'A', Units: 1 },
    { CourseCode: '1', GroupNo: '01', CourseName: 'A updated', Units: 2 },
  ]);
  assert.equal(mapped.length, 1);
  assert.equal(mapped[0].title, 'A updated');
  assert.equal(mapped[0].units, 2);
});

test('handles missing fields safely and recognizes an empty grid', () => {
  const mapped = mapBehsatanRowsToCourses([
    { CourseName: 'درس بدون کد', Professor: '', Units: '', Day: 'نامعلوم' },
  ]);
  assert.equal(mapped.length, 1);
  assert.equal(mapped[0].code, '—');
  assert.equal(mapped[0].units, 0);
  assert.equal(mapped[0].day, -1);
  assert.equal(mapped[0].professor, 'اعلام‌نشده');
  assert.ok(mapped[0].id.startsWith('behsatan-'));

  const empty = parseBehsatanCoursesResponse({
    rset: { grd: [{ xml: '<Root/>', struc }] },
  });
  assert.equal(empty.recognized, true);
  assert.equal(empty.courses.length, 0);
});

test('skips header rows in XML without struc metadata', () => {
  const result = parseBehsatanCoursesResponse({
    rset: {
      grd: [
        {
          xml: '<Root><row F1="کد درس" F2="نام درس" F3="تعداد واحد" F4="استاد"/><row F1="401451" F2="هوش مصنوعی" F3="3" F4="استاد تست"/></Root>',
        },
      ],
    },
  });
  assert.equal(result.courses.length, 1);
  assert.equal(result.courses[0].title, 'هوش مصنوعی');
});

test('parses report 212 BMt rows with C1..C11 columns', () => {
  const xml =
    '<Root>' +
    '<row BREAKORDER="1" B1="40313200054" C1="1211093_01" C2="هوش مصنوعي و تحول ديجيتال" C3="2" C4="0" C5="75" C6="مرد" C7="مهرآبادي محمدجواد&lt;BR&gt;" C8="درس(ت): سه شنبه   15:30-17:30&lt;BR&gt;  امتحان(1405.11.05)  ساعت : 16:00-18:00&lt;BR&gt; " C9="فني و مهندسي _ 15105&lt;BR&gt;" C10="" C11="" />' +
    '<row BREAKORDER="1" C1="1212067_30" C2="ورزش 1" C3="1" C4="1" C5="20" C6="مرد" C7="بهزادي نژاد حافظ&lt;BR&gt;" C8="درس(ع): شنبه      10:00-12:00&lt;BR&gt; " C9="زمين چمن _ 2&lt;BR&gt;" C10="" C11="" />' +
    '<row BREAKORDER="1" C1="1212009_01" C2="آمادگي در برابر حوادث و سوانح" C3="1" C4="0" C5="270" C6="مرد" C7="اساتيد گروه آموزشي &lt;BR&gt;" C8=" امتحان(1405.11.03)  ساعت : 16:00-18:00&lt;BR&gt; " C9="" C10="" C11="" />' +
    '</Root>';

  const result = parseBehsatanCoursesResponse({
    outpar: { BMt: xml, BMs: '<root/>' },
  });
  assert.equal(result.recognized, true);
  assert.equal(result.courses.length, 3);

  const first = result.courses[0];
  assert.equal(first.code, '1211093_01');
  assert.equal(first.title, 'هوش مصنوعی و تحول دیجیتال');
  assert.equal(first.units, 2);
  assert.equal(first.capacity, '75');
  assert.equal(first.professor, 'مهرآبادی محمدجواد');
  assert.equal(first.day, 3);
  assert.equal(first.start, 15.5);
  assert.equal(first.end, 17.5);
  assert.equal(first.exam, '1405/11/05 — 16:00');

  const second = result.courses[1];
  assert.equal(second.code, '1212067_30');
  assert.equal(second.day, 0);
  assert.equal(second.start, 10);
  assert.equal(second.end, 12);
  assert.equal(second.exam, 'اعلام‌نشده');

  const third = result.courses[2];
  assert.equal(third.day, -1);
  assert.equal(third.start, 0);
  assert.equal(third.end, 0);
  assert.equal(third.exam, '1405/11/03 — 16:00');
});

test('filters report rows by C6 gender and keeps mixed classes', () => {
  const xml =
    '<Root>' +
    '<row C1="1001_01" C2="درس آقایان" C3="2" C5="30" C6="مرد" C7="استاد" C8="" />' +
    '<row C1="1001_02" C2="درس خانم‌ها" C3="2" C5="30" C6="زن" C7="استاد" C8="" />' +
    '<row C1="1001_03" C2="درس مختلط" C3="2" C5="30" C6="مختلط" C7="استاد" C8="" />' +
    '</Root>';

  const all = parseBehsatanCoursesResponse({ outpar: { BMt: xml } });
  assert.equal(all.courses.length, 3);
  assert.equal(all.includedRowCount, 3);

  const male = parseBehsatanCoursesResponse(
    { outpar: { BMt: xml } },
    { gender: 'male' },
  );
  assert.deepEqual(
    male.courses.map((course) => course.code),
    ['1001_01', '1001_03'],
  );
  assert.equal(male.rowCount, 3);
  assert.equal(male.includedRowCount, 2);

  const female = parseBehsatanCoursesResponse(
    { outpar: { BMt: xml } },
    { gender: 'female' },
  );
  assert.deepEqual(
    female.courses.map((course) => course.code),
    ['1001_02', '1001_03'],
  );
  assert.equal(female.includedRowCount, 2);
});

test('extracts one course family key from both Behsatan C1 formats', () => {
  assert.equal(getCourseBaseCode('1211093_01'), '1211093');
  assert.equal(getCourseBaseCode('1211093_60'), '1211093');
  assert.equal(getCourseBaseCode('01_1211093'), '1211093');
  assert.equal(getCourseBaseCode('60_1211093'), '1211093');
  assert.equal(getCourseBaseCode('1518152_53'), '1518152');
  assert.equal(getCourseBaseCode('1212067'), '1212067');
});

test('course synchronization inserts, updates, removes, and isolates users', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'qom-store-'));
  process.env.QOM_DATA_DIR = dir;
  const { getUserCourses, syncUserCourses } = await import(
    '../lib/server/course-store.ts'
  );

  const courseA = {
    id: 'a',
    code: '1',
    title: 'A',
    units: 2,
    professor: 'P',
    capacity: '1 از 2',
    faculty: 'F',
    group: 'G',
    day: 0,
    start: 8,
    end: 10,
    exam: 'اعلام‌نشده',
    color: 'blue',
  };
  const courseB = {
    ...courseA,
    id: 'b',
    code: '2',
    title: 'B',
    units: 3,
  };

  let result = await syncUserCourses('client-one', [courseA]);
  assert.deepEqual(result.stats, { inserted: 1, updated: 0, removed: 0, total: 1 });

  result = await syncUserCourses('client-two', [courseB]);
  assert.equal(result.stats.inserted, 1);

  result = await syncUserCourses('client-one', [
    { ...courseA, units: 4 },
    { ...courseB, id: 'c' },
  ]);
  assert.deepEqual(result.stats, { inserted: 1, updated: 1, removed: 0, total: 2 });

  result = await syncUserCourses('client-one', [{ ...courseA, units: 4 }]);
  assert.deepEqual(result.stats, { inserted: 0, updated: 0, removed: 1, total: 1 });

  const otherUser = await getUserCourses('client-two');
  assert.equal(otherUser.courses.length, 1);
  assert.equal(otherUser.courses[0].id, 'b');

  const ownCourses = await getUserCourses('client-one');
  assert.equal(ownCourses.courses.length, 1);
  assert.equal(ownCourses.courses[0].units, 4);

  const storedText = await fs.readFile(path.join(dir, 'courses.json'), 'utf8');
  assert.ok(!storedText.includes('username'));
  assert.ok(!storedText.includes('password'));
});

test('remembered session store saves, isolates, and clears Behsatan sessions', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'qom-session-store-'));
  process.env.QOM_DATA_DIR = dir;
  const {
    getRememberedSession,
    hasRememberedSession,
    saveRememberedSession,
    clearRememberedSession,
  } = await import('../lib/server/remembered-session-store.ts');

  const auth = {
    token: {
      raw: '{"Ticket":"ticket-abc"}',
      ticket: 'ticket-abc',
      idleTimeMinutes: null,
      payload: { Ticket: 'ticket-abc' },
    },
    sid: 'session-id-1',
    ut: '1',
    rp: { sid: 'session-id-1', f: '212', ft: '1' },
  };

  await saveRememberedSession('client-one', {
    cookies: { 'ASP.NET_SessionId': 'cookie-value' },
    auth,
    gender: 'female',
  });

  const loaded = await getRememberedSession('client-one');
  assert.equal(loaded?.gender, 'female');
  assert.deepEqual(loaded?.cookies, { 'ASP.NET_SessionId': 'cookie-value' });
  assert.equal(loaded?.auth.token.raw, '{"Ticket":"ticket-abc"}');
  assert.equal(loaded?.auth.sid, 'session-id-1');

  assert.equal(await hasRememberedSession('client-one'), true);
  assert.equal(await hasRememberedSession('client-two'), false);

  await clearRememberedSession('client-one');
  assert.equal(await hasRememberedSession('client-one'), false);
});
