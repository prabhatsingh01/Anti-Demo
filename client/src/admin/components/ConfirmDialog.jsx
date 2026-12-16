import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmDialog({
  open,
  title = 'Confirm Action',
  message = 'Are you sure you want to continue?',
  confirmLabel = 'Delete',
  danger = true,
  busy = false,
  onConfirm,
  onCancel
}) {
  if (!open) return null;

  return (
    <div className="adm-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="adm-modal adm-modal-sm">
        <div className="adm-modal-header">
          <div className="adm-confirm-title-row">
            <span className={`adm-confirm-icon ${danger ? 'danger' : ''}`}>
              <AlertTriangle size={18} />
            </span>
            <h3 id="confirm-title">{title}</h3>
          </div>
          <button type="button" className="adm-icon-btn" onClick={onCancel} aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>

        <p className="adm-confirm-body">{message}</p>

        <div className="adm-modal-footer">
          <button type="button" className="adm-btn adm-btn-ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className={`adm-btn ${danger ? 'adm-btn-danger' : 'adm-btn-primary'}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
