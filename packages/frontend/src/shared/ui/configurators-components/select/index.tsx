import { memo, FC, useState, useCallback, KeyboardEvent } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select, { SelectChangeEvent } from '@mui/material/Select';
import { f, SxCard, pxToRem } from 'shared/styles';
import { isStr } from 'shared/lib/validators';

interface Props<T> {
  selectedValue: T;
  array: T[] | any[]; // any if component present
  searchBox?: FC<any>; // Если нужен не стандартный поиск in SelectValue
  component?: FC<any>; // Если нужен не стандартный компонент вместо item
  disabled?: boolean;
  sx?: SxCard;
  onSelect: (value: T) => void;
  onSearch?: (value: string) => void;
}

// TODO: Возможно надо перенести в отдельную папку выше
export const SelectValue = memo(
  <T extends string>({
    sx,
    selectedValue,
    disabled,
    array,
    component: ComponentItem,
    searchBox: SearchBox,
    onSelect,
    onSearch,
  }: Props<T>) => {
    const [openSelect, setOpenSelect] = useState(false);

    const handleChange = useCallback(
      (e: SelectChangeEvent) => {
        onSelect(e.target.value as T);
        setOpenSelect(false);
      },
      [onSelect, setOpenSelect],
    );

    const handleClickChip = useCallback(() => !disabled && setOpenSelect(true), [disabled, setOpenSelect]);
    const handleSelectClose = useCallback(() => setOpenSelect(false), [setOpenSelect]);

    // MUI-меню (MenuList) перехватывает одиночные символы своим typeahead-поиском по пунктам
    // списка: символ до поля поиска не доходит, а фокус уезжает на пункт. Поэтому печатные
    // символы из поля поиска выше не пускаем — печатать можно сколько угодно.
    // Остальные клавиши (Escape, Tab, стрелки) пропускаем: Escape закрывает меню на корне
    // Modal, стрелки дают клавиатурную навигацию по списку.
    const handleSearchKeyDown = useCallback((e: KeyboardEvent) => {
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) e.stopPropagation();
    }, []);

    // Фокус при открытии меню MUI уводит на корень меню или первый пункт списка (Menu.autoFocus).
    // Ставим его в поле поиска сразу как только меню смонтировалось (ref-callback, до эффектов
    // FocusTrap) — иначе ввод попадает не в поиск, а в список.
    const handleSearchBoxRef = useCallback((node: HTMLDivElement | null) => {
      node?.querySelector('input')?.focus();
    }, []);

    return (
      <FormControl
        sx={{
          ...f(),
          position: 'relative',
          minWidth: pxToRem(80),
          height: pxToRem(24),
          ...sx?.root,
        }}
      >
        <Chip
          label={selectedValue || 'Выберите'}
          onClick={handleClickChip}
          sx={{
            position: 'absolute',
            top: 0,
            right: 0,
            height: pxToRem(24),
            minWidth: 'max-content',
            color: disabled ? 'rgba(0,0,0,0.38)' : 'inherit',
          }}
        />

        {openSelect && (
          <Select
            variant='standard'
            open={openSelect}
            defaultValue=''
            onClose={handleSelectClose}
            onChange={handleChange}
            // С поиском фокусом управляем сами (см. useEffect выше), иначе Menu.autoFocus
            // уводит его из поля поиска на первый пункт списка
            MenuProps={SearchBox ? { autoFocus: false } : undefined}
            sx={{
              visibility: 'hidden',
              opacity: 0,
              top: pxToRem(40),
              height: pxToRem(38),
            }}
          >
            {SearchBox ? (
              <Box ref={handleSearchBoxRef} onKeyDown={handleSearchKeyDown}>
                <SearchBox onSearch={onSearch} />
              </Box>
            ) : null}
            {array.map((item) => (
              <MenuItem key={isStr(item) ? item : item?.value} value={isStr(item) ? item : item?.value}>
                {ComponentItem ? <ComponentItem item={item} /> : item}
              </MenuItem>
            ))}
          </Select>
        )}
      </FormControl>
    );
  },
);
