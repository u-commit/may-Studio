import { useCallback } from 'react';

/** Quản lý trạng thái và thao tác submit edit cho component. */
export default function useSubmitEdit({
  editing,
  editValue,
  onRename,
  setEditing,
}) {
  return useCallback(
    (event) => {
      event.preventDefault();

      if (!editing) return;

      onRename(editing.type, editing.value, editValue);
      setEditing(null);
    },
    [editing, editValue, onRename, setEditing]
  );
}
