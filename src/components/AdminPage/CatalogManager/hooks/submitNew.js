import { useCallback } from 'react';

/** Quản lý trạng thái và thao tác submit new cho component. */
export default function useSubmitNew({ drafts, onAdd, setDrafts }) {
  return useCallback(
    (type, event) => {
      event.preventDefault();
      onAdd(type, drafts[type]);
      setDrafts((current) => ({ ...current, [type]: '' }));
    },
    [drafts, onAdd, setDrafts]
  );
}
