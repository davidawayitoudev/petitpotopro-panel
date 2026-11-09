// components/admin/tickets/TicketDetailsModal.tsx
import { X, Calendar, User, CreditCard, Tag, QrCode, Download, Phone } from "lucide-react";
import { TicketDisplay, TicketType, TicketDuration, TicketState } from "@/data/models/Ticket";
import { QRCodeSVG } from "qrcode.react";
import { useRef } from "react";

interface TicketDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: TicketDisplay | null;
}

// Configuration pour l'affichage
const typeConfig = {
  [TicketType.STANDARD]: { label: "Standard", color: "bg-blue-100 text-blue-600" },
  [TicketType.VIP]: { label: "VIP", color: "bg-purple-100 text-purple-600" },
};

const dureeConfig = {
  [TicketDuration.SIMPLE]: { label: "Simple", color: "bg-gray-100 text-gray-600" },
  [TicketDuration.PHASE_POULE]: { label: "Phase de poule", color: "bg-green-100 text-green-600" },
  [TicketDuration.TOURNOI_COMPLET]: { label: "Tournoi complet", color: "bg-yellow-100 text-yellow-600" },
};

const etatConfig = {
  [TicketState.VALIDE]: { label: "Valide", color: "bg-green-100 text-green-600" },
  [TicketState.UTILISER]: { label: "Utilisé", color: "bg-gray-100 text-gray-600" },
  [TicketState.SUPPRIMER]: { label: "Supprimé", color: "bg-red-100 text-red-600" },
};

const TicketDetailsModal = ({ isOpen, onClose, ticket }: TicketDetailsModalProps) => {
  const qrRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !ticket) return null;

  // Formatage de la date
  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Données pour le QR code
  const qrData = JSON.stringify({
    id: ticket.id,
    code: ticket.code || ticket.id,
    type: "ticket",
    valid: ticket.etat === TicketState.VALIDE
  });

  const handleDownloadQR = () => {
    if (!qrRef.current) return;
    
    // Chercher l'élément SVG à l'intérieur du conteneur
    const svgElement = qrRef.current.querySelector('svg');
    
    if (!svgElement) return;
    
    // Convertir le SVG en canvas pour téléchargement
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    // Sérialiser le SVG
    const svgData = new XMLSerializer().serializeToString(svgElement);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    
    img.onload = () => {
      canvas.width = 300;
      canvas.height = 300;
      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
      
      const pngUrl = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.href = pngUrl;
      downloadLink.download = `ticket-${ticket.code || 'sans-code'}.png`;
      downloadLink.click();
      
      URL.revokeObjectURL(url);
    };
    
    img.src = url;
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* En-tête */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white">
          <h2 className="text-lg font-bold text-[#1E293B]">Détails du ticket</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Informations principales */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Code du ticket */}
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs text-gray-500 mb-1">Code ticket</p>
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-[hsl(var(--primary))]" />
                <span className="font-mono font-bold text-[#1E293B]">
                  {ticket.code || '—'}
                </span>
              </div>
            </div>

            {/* État */}
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-xs text-gray-500 mb-1">État</p>
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${etatConfig[ticket.etat]?.color}`}>
                {etatConfig[ticket.etat]?.label}
              </span>
            </div>
          </div>

          {/* Informations utilisateur */}
          <div className="border-t border-gray-100 pt-4">
            <h3 className="text-sm font-semibold text-[#1E293B] mb-3 flex items-center gap-2">
              <User className="w-4 h-4 text-[hsl(var(--primary))]" />
              Informations utilisateur
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Nom complet</p>
                <p className="text-sm font-medium text-[#1E293B]">{ticket.userName}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Téléphone</p>
                <p className="text-sm font-medium text-[#1E293B] flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-gray-400" />
                  {ticket.userPhone}
                </p>
              </div>
            </div>
          </div>

          {/* Informations ticket */}
          <div className="border-t border-gray-100 pt-4">
            <h3 className="text-sm font-semibold text-[#1E293B] mb-3 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[hsl(var(--primary))]" />
              Détails du ticket
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Type</p>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${typeConfig[ticket.type]?.color}`}>
                  {typeConfig[ticket.type]?.label}
                </span>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Durée</p>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${dureeConfig[ticket.duree]?.color}`}>
                  {dureeConfig[ticket.duree]?.label}
                </span>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Prix</p>
                <p className="text-sm font-bold text-[hsl(var(--primary))]">
                  {typeof ticket.amount === 'number' ? ticket.amount.toLocaleString('fr-FR') : ticket.amount} FCFA
                </p>
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className="border-t border-gray-100 pt-4">
            <h3 className="text-sm font-semibold text-[#1E293B] mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[hsl(var(--primary))]" />
              Dates
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Date d'achat</p>
                <p className="text-sm font-medium text-[#1E293B]">{formatDate(ticket.date)}</p>
              </div>
              {ticket.lastScanDate && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">Dernier scan</p>
                  <p className="text-sm font-medium text-[#1E293B]">{formatDate(ticket.lastScanDate)}</p>
                </div>
              )}
            </div>
          </div>

          {/* QR Code */}
          <div className="border-t border-gray-100 pt-4">
            <h3 className="text-sm font-semibold text-[#1E293B] mb-3 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-[hsl(var(--primary))]" />
              QR Code du ticket
            </h3>
            <div className="flex flex-col items-center bg-gray-50 rounded-lg p-6">
              <div ref={qrRef} className="bg-white p-4 rounded-lg shadow-sm mb-4">
                <QRCodeSVG
                  value={qrData}
                  size={200}
                  level="H"
                  includeMargin={true}
                  bgColor="#FFFFFF"
                  fgColor="hsl(var(--primary))"
                />
              </div>
              <p className="text-xs text-gray-500 mb-3 text-center">
                Scannez ce code pour valider l'entrée du ticket
              </p>
              <button
                onClick={handleDownloadQR}
                className="flex items-center gap-2 px-4 py-2 bg-[hsl(var(--primary))] text-white rounded-lg hover:bg-[hsl(var(--primary-hover))] transition-colors text-sm"
              >
                <Download className="w-4 h-4" />
                Télécharger le QR code
              </button>
            </div>
          </div>
        </div>

        {/* Pied du modal */}
        <div className="flex justify-end gap-2 p-5 border-t border-gray-100">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

export default TicketDetailsModal;