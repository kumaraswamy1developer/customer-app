
import React from 'react';
export default function ConfirmModal({ open, title='Are you sure?', description, confirmText='Confirm', cancelText='Cancel', onConfirm, onCancel }){
  if(!open) return null;
  return (<div className="modal-backdrop" onClick={onCancel}>
    <div className="panel" onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true">
      <h3>{title}</h3>{description && <p>{description}</p>}
      <div style={{display:'flex',gap:8,justifyContent:'flex-end'}}>
        <button onClick={onCancel}>Cancel</button>
        <button onClick={onConfirm}>Delete</button>
      </div>
    </div></div>);
}
