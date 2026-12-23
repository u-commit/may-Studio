import { useState } from 'react';
import useSubmitNew from './submitNew';
import useSubmitEdit from './submitEdit';
/** Quản lý trạng thái và thao tác catalog manager cho component. */
export default function useCatalogManager({ onAdd, onRename }) {
  const [editing, setEditing] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [drafts, setDrafts] = useState({
    categories: '',
    manufacturers: '',
    colors: '',
    sizes: '',
  });
  const submitNew = useSubmitNew({
    drafts,
    onAdd,
    setDrafts,
  });
  const submitEdit = useSubmitEdit({
    editing,
    editValue,
    onRename,
    setEditing,
  });
  return {
    editing,
    setEditing,
    editValue,
    setEditValue,
    expanded,
    setExpanded,
    drafts,
    setDrafts,
    submitNew,
    submitEdit,
  };
}
