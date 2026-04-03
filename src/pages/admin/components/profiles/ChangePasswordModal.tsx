// components/admin/ChangePasswordModal.tsx
import React, { useState } from 'react';
import { X, Lock, Key, Save, Eye, EyeOff } from 'lucide-react';
import AdminService from '@/api/services/adminService';
import { ChangeAdminPasswordDTO } from '@/data/models/Admin';
import authService from '@/api/services/adminAuthService'; // ← Ajouter

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminId: string;
  onSuccess?: () => void;
}

const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ isOpen, onClose, adminId, onSuccess }) => {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    if (newPassword !== confirmPassword) {
      setError('Les nouveaux mots de passe ne correspondent pas');
      return;
    }
    
    if (newPassword.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }
    
    if (newPassword === oldPassword) {
      setError('Le nouveau mot de passe doit être différent de l\'ancien');
      return;
    }
    
    setLoading(true);
    
    try {
      const data: ChangeAdminPasswordDTO = {
        id: adminId,
        oldPassword: oldPassword,
        newPassword: newPassword
      };
      
      await AdminService.changePassword(data);
      
      // 🔑 Le mot de passe a changé, mais l'admin reste le même
      // On garde l'admin dans localStorage, mais on peut forcer un refresh
      const currentAdmin = authService.getAdmin();
      if (currentAdmin) {
        console.log('✅ Mot de passe changé pour:', currentAdmin.email);
        // Optionnel: Ajouter une date de dernier changement
        authService.setAdmin({
          ...currentAdmin,
        //   passwordLastChanged: new Date().toISOString()
        });
      }
      
      setSuccess(true);
      
      setTimeout(() => {
        onSuccess?.();
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du changement de mot de passe');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h3 style={styles.title}>Changer le mot de passe</h3>
          <button onClick={onClose} style={styles.closeBtn}>
            <X size={20} />
          </button>
        </div>

        {success ? (
          <div style={styles.successMessage}>
            <CheckCircle2 size={48} style={{ color: '#10b981', marginBottom: '16px' }} />
            <h4>Mot de passe modifié !</h4>
            <p>Votre mot de passe a été mis à jour avec succès.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={styles.formGroup}>
              <label style={styles.label}>
                <Lock size={16} />
                Ancien mot de passe
              </label>
              <div style={styles.passwordWrapper}>
                <input
                  type={showOldPassword ? 'text' : 'password'}
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  style={styles.passwordInput}
                  placeholder="Entrez votre ancien mot de passe"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowOldPassword(!showOldPassword)}
                  style={styles.eyeBtn}
                >
                  {showOldPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>
                <Key size={16} />
                Nouveau mot de passe
              </label>
              <div style={styles.passwordWrapper}>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  style={styles.passwordInput}
                  placeholder="Au moins 6 caractères"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  style={styles.eyeBtn}
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <div style={styles.passwordHint}>
                {newPassword.length > 0 && (
                  <span style={{
                    color: newPassword.length >= 6 ? '#10b981' : '#f59e0b',
                    fontSize: '11px'
                  }}>
                    {newPassword.length >= 6 ? '✓ Mot de passe valide' : '⚠️ Minimum 6 caractères'}
                  </span>
                )}
              </div>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>
                <Key size={16} />
                Confirmer le nouveau mot de passe
              </label>
              <div style={styles.passwordWrapper}>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={styles.passwordInput}
                  placeholder="Confirmez votre nouveau mot de passe"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={styles.eyeBtn}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {confirmPassword && newPassword !== confirmPassword && (
                <div style={{ color: '#dc2626', fontSize: '11px', marginTop: '4px' }}>
                  Les mots de passe ne correspondent pas
                </div>
              )}
            </div>

            {error && <div style={styles.error}>{error}</div>}

            <div style={styles.actions}>
              <button type="button" onClick={onClose} style={styles.cancelBtn}>
                Annuler
              </button>
              <button type="submit" disabled={loading} style={styles.submitBtn}>
                <Save size={16} />
                {loading ? 'Changement...' : 'Changer le mot de passe'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

const CheckCircle2 = ({ size, style }: { size: number; style?: React.CSSProperties }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={style}
  >
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

const styles = {
  overlay: {
    position: 'fixed' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    backgroundColor: 'white',
    borderRadius: '20px',
    padding: '32px',
    width: '90%',
    maxWidth: '500px',
    boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
  },
  title: {
    fontSize: '20px',
    fontWeight: 700,
    color: '#1e293b',
    margin: 0,
  },
  closeBtn: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    border: 'none',
    background: '#f1f5f9',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#64748b',
  },
  formGroup: {
    marginBottom: '20px',
  },
  label: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '14px',
    fontWeight: 600,
    color: '#334155',
    marginBottom: '8px',
  },
  passwordWrapper: {
    position: 'relative' as const,
  },
  passwordInput: {
    width: '100%',
    padding: '12px 40px 12px 16px',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    fontSize: '14px',
    outline: 'none',
    transition: 'all 0.2s',
  },
  eyeBtn: {
    position: 'absolute' as const,
    right: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#94a3b8',
    padding: 0,
  },
  passwordHint: {
    marginTop: '4px',
    fontSize: '11px',
  },
  error: {
    padding: '12px',
    borderRadius: '10px',
    backgroundColor: '#fee2e2',
    color: '#dc2626',
    fontSize: '13px',
    marginBottom: '20px',
  },
  successMessage: {
    textAlign: 'center' as const,
    padding: '32px 0',
  },
  actions: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'flex-end',
    marginTop: '24px',
  },
  cancelBtn: {
    padding: '10px 20px',
    borderRadius: '10px',
    border: '1px solid #e2e8f0',
    background: 'white',
    color: '#64748b',
    fontWeight: 600,
    cursor: 'pointer',
  },
  submitBtn: {
    padding: '10px 20px',
    borderRadius: '10px',
    border: 'none',
    background: '#006B3F',
    color: 'white',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
};

export default ChangePasswordModal;