'use client';

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox';

interface CustomComboBoxProps {
  items: string[];
  emptyText: string;
  placeholder: string;
  value?: string;
  onValueChange?: (value: string) => void;
}

export default function CustomComboBox({
  items,
  emptyText,
  placeholder,
  value,
  onValueChange,
}: CustomComboBoxProps) {
  return (
    <Combobox
      items={items}
      value={value}
      onValueChange={(nextValue) => {
        if (typeof nextValue === 'string') onValueChange?.(nextValue);
      }}
    >
      <ComboboxInput placeholder={placeholder} />
      <ComboboxContent>
        <ComboboxEmpty>{emptyText}</ComboboxEmpty>
        <ComboboxList>
          {(item) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
