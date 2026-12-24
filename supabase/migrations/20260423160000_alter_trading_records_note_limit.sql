alter table public.trading_records
  drop constraint trading_records_note_length_check,
  add constraint trading_records_note_length_check check (note is null or char_length(note) <= 2000);