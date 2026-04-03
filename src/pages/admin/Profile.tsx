import React, { useState } from 'react';
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { 
  User, 
  Mail, 
  Shield, 
  Calendar, 
  Camera,
  ArrowLeft,
  Clock,
  CheckCircle2,
  Edit2,
  Key
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import EditProfileModal from './components/profiles/EditProfileModal';
import ChangePasswordModal from './components/profiles/ChangePasswordModal';


const AdminProfile = () => {
  const { admin, refreshAdmin } = useAdminAuth();
  const navigate = useNavigate();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [updating, setUpdating] = useState(false);

  if (!admin) return null;

  const getInitials = () => {
    if (admin.nom) {
      return admin.nom.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
    }
    return admin.email.substring(0, 2).toUpperCase();
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleProfileUpdate = async () => {
    setUpdating(true);
    try {
      // Rafraîchir les données de l'admin depuis le serveur
      await refreshAdmin();
      console.log('✅ Profil mis à jour avec succès');
    } catch (error) {
      console.error('❌ Erreur lors de la mise à jour du profil:', error);
    } finally {
      setUpdating(false);
    }
  };

  const handlePasswordChange = async () => {
    try {
      // Optionnel: Rafraîchir les données ou déconnecter l'utilisateur
      console.log('✅ Mot de passe changé avec succès');
      // Vous pouvez aussi déconnecter l'utilisateur pour qu'il se reconnecte
      // setTimeout(() => logout(), 2000);
    } catch (error) {
      console.error('❌ Erreur lors du changement de mot de passe:', error);
    }
  };

  return (
    <div className="profile-container">
      <style>{`
        .profile-container {
          max-width: 1000px;
          margin: 0 auto;
        }
        .profile-header {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 32px;
        }
        .btn-back {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          border: 1px solid #e2e8f0;
          background: white;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748b;
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn-back:hover {
          background: #f8fafc;
          color: #006B3F;
          border-color: #006B3F;
        }
        .profile-grid {
          display: grid;
          grid-template-columns: 1fr 2fr;
          gap: 32px;
        }
        @media (max-width: 768px) {
          .profile-grid {
            grid-template-columns: 1fr;
          }
        }
        .card {
          background: white;
          border-radius: 20px;
          border: 1px solid #f0f0f0;
          box-shadow: 0 4px 20px rgba(0,0,0,0.03);
          overflow: hidden;
        }
        .profile-sidebar-card {
          padding: 40px 24px;
          text-align: center;
        }
        .avatar-large {
          width: 120px;
          height: 120px;
          border-radius: 30px;
          background: linear-gradient(135deg, #006B3F 0%, #00a85a 100%);
          margin: 0 auto 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 42px;
          font-weight: 700;
          position: relative;
          box-shadow: 0 10px 25px rgba(0, 107, 63, 0.2);
        }
        .avatar-edit {
          position: absolute;
          bottom: -5px;
          right: -5px;
          width: 36px;
          height: 36px;
          border-radius: 12px;
          background: white;
          border: 2px solid #f8f7fa;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #006B3F;
          cursor: pointer;
          box-shadow: 0 4px 10px rgba(0,0,0,0.1);
        }
        .profile-name {
          font-size: 24px;
          font-weight: 700;
          color: #1e293b;
          margin: 0 0 8px;
        }
        .profile-role-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          background: rgba(0, 107, 63, 0.08);
          color: #006B3F;
          border-radius: 100px;
          font-size: 13px;
          font-weight: 600;
        }
        .info-card {
          padding: 32px;
        }
        .section-title {
          font-size: 18px;
          font-weight: 600;
          color: #1e293b;
          margin: 0 0 24px;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
        }
        @media (max-width: 480px) {
          .info-grid {
            grid-template-columns: 1fr;
          }
        }
        .info-item {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .info-label {
          font-size: 12px;
          font-weight: 600;
          color: #94a3b8;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .info-value {
          font-size: 15px;
          font-weight: 500;
          color: #334155;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .status-active {
          color: #10b981;
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 13px;
          font-weight: 600;
        }
        .divider {
          height: 1px;
          background: #f1f5f9;
          margin: 32px 0;
        }
        .activity-item {
          display: flex;
          gap: 16px;
          margin-bottom: 20px;
        }
        .activity-icon {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: #f8fafc;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748b;
          flex-shrink: 0;
        }
        .activity-content {
          flex: 1;
        }
        .activity-text {
          font-size: 14px;
          color: #334155;
          margin: 0 0 4px;
        }
        .activity-time {
          font-size: 12px;
          color: #94a3b8;
        }
        .action-buttons {
          display: flex;
          gap: 12px;
          margin-top: 32px;
        }
        .btn-primary {
          flex: 1;
          padding: 12px 20px;
          border-radius: 12px;
          border: none;
          background: #006B3F;
          color: white;
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: all 0.2s;
          box-shadow: 0 4px 12px rgba(0, 107, 63, 0.2);
        }
        .btn-primary:hover {
          background: #005a35;
          transform: translateY(-2px);
        }
        .btn-secondary {
          flex: 1;
          padding: 12px 20px;
          border-radius: 12px;
          border: 1px solid #e2e8f0;
          background: white;
          color: #64748b;
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: all 0.2s;
        }
        .btn-secondary:hover {
          background: #f8fafc;
          border-color: #006B3F;
          color: #006B3F;
        }
        .btn-secondary:disabled, .btn-primary:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }
      `}</style>

      <div className="profile-header">
        <button onClick={() => navigate(-1)} className="btn-back">
          <ArrowLeft size={18} />
        </button>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#1e293b', margin: 0 }}>Mon Profil Administrateur</h1>
      </div>

      <div className="profile-grid">
        {/* Sidebar */}
        <div className="profile-sidebar">
          <div className="card profile-sidebar-card">
            <div className="avatar-large">
              {getInitials()}
              <div className="avatar-edit" title="Changer l'avatar (bientôt disponible)">
                <Camera size={16} />
              </div>
            </div>
            <h2 className="profile-name">{admin.nom || "Administrateur"}</h2>
            <div className="profile-role-badge">
              <Shield size={14} />
              <span>{admin.role || "Admin Principal"}</span>
            </div>
            <div className="divider"></div>
            <div style={{ textAlign: 'left' }}>
              <div className="status-active" style={{ marginBottom: '16px' }}>
                <CheckCircle2 size={16} /> Compte Vérifié
              </div>
              <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.6 }}>
                Accès privilégié au système de gestion Petitpoto. Toutes les actions effectuées avec ce compte sont journalisées.
              </p>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="profile-content">
          <div className="card info-card">
            <h3 className="section-title">
              <User size={20} style={{ color: '#006B3F' }} />
              Informations Personnelles
            </h3>
            
            <div className="info-grid">
              <div className="info-item">
                <span className="info-label">Nom Complet</span>
                <span className="info-value">
                  <User size={16} style={{ color: '#94a3b8' }} />
                  {admin.nom || "Non renseigné"}
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Adresse Email</span>
                <span className="info-value">
                  <Mail size={16} style={{ color: '#94a3b8' }} />
                  {admin.email}
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Rôle</span>
                <span className="info-value">
                  <Shield size={16} style={{ color: '#94a3b8' }} />
                  {admin.role || "Administrateur"}
                </span>
              </div>
            </div>

            <div className="divider"></div>

            <h3 className="section-title">
              <Clock size={20} style={{ color: '#006B3F' }} />
              Historique & Sécurité
            </h3>

            <div className="activity-item">
              <div className="activity-icon">
                <Calendar size={18} />
              </div>
              <div className="activity-content">
                <p className="activity-text">Création du compte</p>
                <p className="activity-time">{formatDate(admin.createdAt)}</p>
              </div>
            </div>

            <div className="activity-item">
              <div className="activity-icon">
                <Shield size={18} />
              </div>
              <div className="activity-content">
                <p className="activity-text">Dernière connexion sécurisée</p>
                <p className="activity-time">Aujourd'hui à {new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
              </div>
            </div>
            
            <div className="action-buttons">
              <button 
                onClick={() => setIsEditModalOpen(true)}
                className="btn-secondary"
                disabled={updating}
              >
                <Edit2 size={16} />
                Modifier le profil
              </button>
              <button 
                onClick={() => setIsPasswordModalOpen(true)}
                className="btn-primary"
              >
                <Key size={16} />
                Changer le mot de passe
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        admin={admin}
        onSuccess={handleProfileUpdate}
      />

      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        adminId={admin.id}
        onSuccess={handlePasswordChange}
      />
    </div>
  );
};

export default AdminProfile;