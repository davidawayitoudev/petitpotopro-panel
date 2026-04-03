// // components/admin/transactions/TransactionForm.tsx
// import { useState, useEffect, useRef } from "react";
// import { X, Wallet, Phone, User, DollarSign, ArrowDownRight, ArrowUpRight, ChevronDown } from "lucide-react";
// import { TransactionType } from "@/data/models/Transaction";
// import UserService from "@/api/services/userServices";

// interface TransactionFormProps {
//   isOpen: boolean;
//   onClose: () => void;
//   onSubmit: (data: any) => Promise<void>;
//   initialData?: any;
//   title: string;
//   currentAdminId: string; // Utilisé mais pas affiché
// }

// const TransactionForm = ({ isOpen, onClose, onSubmit, initialData, title, currentAdminId }: TransactionFormProps) => {
//   const [formData, setFormData] = useState({
//     amount: "",
//     frais: "0",
//     type: TransactionType.DEPOT,
//     phone: "",
//     user: "",
//   });
//   const [users, setUsers] = useState<any[]>([]);
//   const [showUserDropdown, setShowUserDropdown] = useState(false);
//   const [searchTerm, setSearchTerm] = useState("");
//   const [selectedUser, setSelectedUser] = useState<any>(null);
//   const [loading, setLoading] = useState(false);
//   const [errors, setErrors] = useState<Record<string, string>>({});
  
//   const dropdownRef = useRef<HTMLDivElement>(null);
//   const inputRef = useRef<HTMLInputElement>(null);

//   // Charger les utilisateurs
//   useEffect(() => {
//     loadData();
//   }, []);

//   // Fermer le dropdown quand on clique à l'extérieur
//   useEffect(() => {
//     const handleClickOutside = (event: MouseEvent) => {
//       if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
//         setShowUserDropdown(false);
//       }
//     };

//     document.addEventListener('mousedown', handleClickOutside);
//     return () => document.removeEventListener('mousedown', handleClickOutside);
//   }, []);

//   useEffect(() => {
//     if (initialData) {
//       setFormData({
//         amount: initialData.amount?.toString() || "",
//         frais: initialData.frais?.toString() || "0",
//         type: initialData.type || TransactionType.DEPOT,
//         phone: initialData.phone || "",
//         user: initialData.user?.id || initialData.user || "",
//       });
      
//       if (initialData.user) {
//         const user = users.find(u => u.id === (initialData.user?.id || initialData.user));
//         setSelectedUser(user);
//         if (user) {
//           setSearchTerm(user.nomComplet || `${user.firstname} ${user.lastname}`);
//         }
//       } else if (initialData.phone) {
//         setSearchTerm(initialData.phone);
//       }
//     } else {
//       resetForm();
//     }
//   }, [initialData, users]);

//   const loadData = async () => {
//     try {
//       const usersData = await UserService.getAllUsers();
//       setUsers(usersData);
//     } catch (error) {
//       console.error('Erreur chargement données:', error);
//     }
//   };

//   const resetForm = () => {
//     setFormData({
//       amount: "",
//       frais: "0",
//       type: TransactionType.DEPOT,
//       phone: "",
//       user: "",
//     });
//     setSelectedUser(null);
//     setSearchTerm("");
//     setErrors({});
//   };

//   const handleClose = () => {
//     resetForm();
//     onClose();
//   };

//   const handleUserSelect = (user: any) => {
//     setSelectedUser(user);
//     setFormData({
//       ...formData,
//       user: user.id,
//       phone: user.phone,
//     });
//     setSearchTerm(user.nomComplet || `${user.firstname} ${user.lastname}`);
//     setShowUserDropdown(false);
//   };

//   const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const value = e.target.value;
//     setFormData({ 
//       ...formData, 
//       phone: value,
//       user: "" // On désassocie l'utilisateur quand on modifie manuellement
//     });
//     setSelectedUser(null);
//     setSearchTerm(value);
//   };

//   const handleInputFocus = () => {
//     setShowUserDropdown(true);
//   };

//   const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const value = e.target.value;
//     setSearchTerm(value);
//     handlePhoneChange(e);
//   };

//   const filteredUsers = users.filter(user => {
//     const searchLower = searchTerm.toLowerCase();
//     const userName = (user.nomComplet || `${user.firstname} ${user.lastname}`).toLowerCase();
//     const userPhone = user.phone.toLowerCase();
//     return userName.includes(searchLower) || userPhone.includes(searchLower);
//   });

//   const validateForm = () => {
//     const newErrors: Record<string, string> = {};
    
//     if (!formData.amount || parseFloat(formData.amount) <= 0) {
//       newErrors.amount = "Le montant doit être supérieur à 0";
//     }
    
//     if (!formData.frais || parseFloat(formData.frais) < 0) {
//       newErrors.frais = "Les frais doivent être >= 0";
//     }
    
//     if (!formData.phone.trim()) {
//       newErrors.phone = "Le numéro de téléphone est requis";
//     } else if (!/^[0-9+\-\s]+$/.test(formData.phone)) {
//       newErrors.phone = "Format de téléphone invalide";
//     }
    
//     setErrors(newErrors);
//     return Object.keys(newErrors).length === 0;
//   };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
    
//     if (!validateForm()) return;
    
//     setLoading(true);
//     try {
//       // Construction de l'objet avec l'admin actuel
//       const submitData: any = {
//         amount: parseFloat(formData.amount),
//         frais: parseFloat(formData.frais),
//         type: formData.type,
//         admin: currentAdminId, // Ajout de l'admin actuel automatiquement
//         phone: formData.phone,
//         ...(selectedUser ? { user: selectedUser.id } : {})
//       };
      
//       if (initialData?.id) {
//         await onSubmit({ ...submitData, id: initialData.id });
//       } else {
//         await onSubmit(submitData);
//       }
      
//       handleClose();
//     } catch (error) {
//       console.error('Erreur:', error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   if (!isOpen) return null;

//   return (
//     <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
//       <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
//         <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white">
//           <h2 className="text-lg font-bold text-[#1E293B]">{title}</h2>
//           <button
//             onClick={handleClose}
//             className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
//           >
//             <X className="w-5 h-5" />
//           </button>
//         </div>

//         <form onSubmit={handleSubmit} className="p-5 space-y-4">
//           {/* Type de transaction */}
//           <div>
//             <label className="block text-xs font-medium text-gray-500 mb-1">
//               Type de transaction <span className="text-red-400">*</span>
//             </label>
//             <div className="grid grid-cols-2 gap-3">
//               <button
//                 type="button"
//                 onClick={() => setFormData({ ...formData, type: TransactionType.DEPOT })}
//                 className={`p-3 rounded-lg border-2 transition-all ${
//                   formData.type === TransactionType.DEPOT
//                     ? 'border-green-500 bg-green-50 text-green-700'
//                     : 'border-gray-200 hover:border-gray-300'
//                 }`}
//               >
//                 <div className="flex items-center justify-center gap-2">
//                   <ArrowUpRight className="w-4 h-4" />
//                   <span className="font-medium">Dépôt</span>
//                 </div>
//               </button>
//               <button
//                 type="button"
//                 onClick={() => setFormData({ ...formData, type: TransactionType.RETRAIT })}
//                 className={`p-3 rounded-lg border-2 transition-all ${
//                   formData.type === TransactionType.RETRAIT
//                     ? 'border-red-500 bg-red-50 text-red-700'
//                     : 'border-gray-200 hover:border-gray-300'
//                 }`}
//               >
//                 <div className="flex items-center justify-center gap-2">
//                   <ArrowDownRight className="w-4 h-4" />
//                   <span className="font-medium">Retrait</span>
//                 </div>
//               </button>
//             </div>
//           </div>

//           {/* Montant */}
//           <div>
//             <label className="block text-xs font-medium text-gray-500 mb-1">
//               Montant <span className="text-red-400">*</span>
//             </label>
//             <div className="relative">
//               <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
//               <input
//                 type="number"
//                 value={formData.amount}
//                 onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
//                 className={`w-full pl-9 pr-3 py-2 rounded-lg border ${
//                   errors.amount ? 'border-red-300' : 'border-gray-200'
//                 } focus:outline-none focus:border-[#006B3F] focus:ring-2 focus:ring-[#006B3F]/10`}
//                 placeholder="Ex: 10000"
//               />
//             </div>
//             {errors.amount && <p className="text-xs text-red-500 mt-1">{errors.amount}</p>}
//           </div>

//           {/* Frais */}
//           <div>
//             <label className="block text-xs font-medium text-gray-500 mb-1">
//               Frais <span className="text-red-400">*</span>
//             </label>
//             <div className="relative">
//               <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
//               <input
//                 type="number"
//                 value={formData.frais}
//                 onChange={(e) => setFormData({ ...formData, frais: e.target.value })}
//                 className={`w-full pl-9 pr-3 py-2 rounded-lg border ${
//                   errors.frais ? 'border-red-300' : 'border-gray-200'
//                 } focus:outline-none focus:border-[#006B3F] focus:ring-2 focus:ring-[#006B3F]/10`}
//                 placeholder="Ex: 0"
//               />
//             </div>
//             {errors.frais && <p className="text-xs text-red-500 mt-1">{errors.frais}</p>}
//           </div>

//           {/* Champ téléphone avec dropdown */}
//           <div ref={dropdownRef} className="relative">
//             <label className="block text-xs font-medium text-gray-500 mb-1">
//               Numéro du bénéficiaire <span className="text-red-400">*</span>
//             </label>
//             <div className="relative">
//               <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 z-10" />
//               <input
//                 ref={inputRef}
//                 type="text"
//                 value={searchTerm}
//                 onChange={handleInputChange}
//                 onFocus={handleInputFocus}
//                 className={`w-full pl-9 pr-10 py-2 rounded-lg border ${
//                   errors.phone ? 'border-red-300' : 'border-gray-200'
//                 } focus:outline-none focus:border-[#006B3F] focus:ring-2 focus:ring-[#006B3F]/10`}
//                 placeholder="Numéro de téléphone ou nom de l'utilisateur"
//                 autoComplete="off"
//               />
//               <button
//                 type="button"
//                 onClick={() => setShowUserDropdown(!showUserDropdown)}
//                 className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
//               >
//                 <ChevronDown className="w-4 h-4" />
//               </button>
//             </div>
            
//             {/* Dropdown des utilisateurs */}
//             {showUserDropdown && (
//               <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
//                 {filteredUsers.length > 0 ? (
//                   filteredUsers.map((user) => (
//                     <button
//                       key={user.id}
//                       type="button"
//                       onClick={() => handleUserSelect(user)}
//                       className="w-full px-4 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 focus:outline-none border-b border-gray-100 last:border-0"
//                     >
//                       <div className="flex items-center gap-3">
//                         <div className="w-8 h-8 rounded-full bg-[#006B3F]/10 flex items-center justify-center text-[#006B3F] font-bold text-xs">
//                           {user.initiales || `${user.firstname?.[0] || ''}${user.lastname?.[0] || ''}`}
//                         </div>
//                         <div className="flex-1">
//                           <p className="text-sm font-medium text-gray-900">
//                             {user.nomComplet || `${user.firstname} ${user.lastname}`}
//                           </p>
//                           <p className="text-xs text-gray-500">{user.phone}</p>
//                         </div>
//                       </div>
//                     </button>
//                   ))
//                 ) : (
//                   <div className="px-4 py-3 text-sm text-gray-500 text-center">
//                     Aucun utilisateur trouvé
//                   </div>
//                 )}
                
//                 {/* Option pour utiliser le numéro saisi */}
//                 {searchTerm && !filteredUsers.some(u => u.phone === searchTerm) && (
//                   <button
//                     type="button"
//                     onClick={() => {
//                       setFormData({ ...formData, phone: searchTerm, user: "" });
//                       setSelectedUser(null);
//                       setShowUserDropdown(false);
//                     }}
//                     className="w-full px-4 py-2 text-left hover:bg-gray-50 border-t border-gray-100"
//                   >
//                     <div className="flex items-center gap-2">
//                       <Phone className="w-4 h-4 text-gray-400" />
//                       <span className="text-sm text-gray-600">
//                         Utiliser le numéro : <span className="font-medium">{searchTerm}</span>
//                       </span>
//                     </div>
//                   </button>
//                 )}
//               </div>
//             )}
            
//             {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
            
//             {/* Indicateur utilisateur sélectionné */}
//             {selectedUser && (
//               <div className="mt-2 p-2 bg-green-50 rounded-lg border border-green-100 flex items-center gap-2">
//                 <User className="w-4 h-4 text-green-600" />
//                 <span className="text-xs text-green-700">
//                   Utilisateur sélectionné : <strong>{selectedUser.nomComplet || `${selectedUser.firstname} ${selectedUser.lastname}`}</strong>
//                 </span>
//               </div>
//             )}
//           </div>

//           {/* Boutons */}
//           <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
//             <button
//               type="button"
//               onClick={handleClose}
//               className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
//             >
//               Annuler
//             </button>
//             <button
//               type="submit"
//               disabled={loading}
//               className="px-4 py-2 text-sm bg-[#006B3F] text-white rounded-lg hover:bg-[#007a47] transition-colors disabled:opacity-50"
//             >
//               {loading ? 'Enregistrement...' : initialData ? 'Modifier' : 'Créer'}
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// };

// export default TransactionForm;


// components/admin/transactions/TransactionForm.tsx
import { useState, useEffect, useRef } from "react";
import { 
  X, Wallet, Phone, User, DollarSign, 
  ArrowDownRight, ArrowUpRight, ChevronDown, Key 
} from "lucide-react";
import { TransactionType } from "@/data/models/Transaction";
import UserService from "@/api/services/userServices";
import { log } from "console";
import { useAdminAuth } from "@/contexts/AdminAuthContext";

interface TransactionFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  initialData?: any;
  title: string;
  currentAdminId: string;
}

const TransactionForm = ({ isOpen, onClose, onSubmit, initialData, title, currentAdminId }: TransactionFormProps) => {
  const [formData, setFormData] = useState({
    amount: "",
    frais: "0",
    pass: "", // Réactivé
    type: TransactionType.DEPOT,
    phone: "",
    user: "",
  });

  const { admin } = useAdminAuth();
  
  console.log('=== DEBUG ADMIN CONNECTÉ ===');
  console.log('Admin complet:', admin);
  console.log('Admin ID:', admin?.id);
  console.log('Admin email:', admin?.email);
  console.log('Admin nom:', admin?.nom);

  const [users, setUsers] = useState<any[]>([]);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Charger les utilisateurs
  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialData) {
      const user = users.find(u => u.id === (initialData.user?.id || initialData.user));
      
      setFormData({
        amount: initialData.amount?.toString() || "",
        frais: initialData.frais?.toString() || "0",
        pass: "", // Ne pas afficher le pass existant
        type: initialData.type || TransactionType.DEPOT,
        phone: initialData.phone || "",
        user: initialData.user?.id || initialData.user || "",
      });
      
      if (user) {
        setSelectedUser(user);
        setSearchTerm(user.nomComplet || `${user.firstname} ${user.lastname}`);
      } else if (initialData.phone) {
        setSearchTerm(initialData.phone);
      }
    } else {
      resetForm();
    }
  }, [initialData, users]);

  // Fermer le dropdown quand on clique à l'extérieur
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowUserDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadData = async () => {
    try {
      const usersData = await UserService.getAllUsers();
      setUsers(usersData);
    } catch (error) {
      console.error('Erreur chargement utilisateurs:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      amount: "",
      frais: "0",
      pass: "",
      type: TransactionType.DEPOT,
      phone: "",
      user: "",
    });
    setSelectedUser(null);
    setSearchTerm("");
    setErrors({});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleUserSelect = (user: any) => {
    setSelectedUser(user);
    setFormData({
      ...formData,
      user: user.id,
      phone: user.phone,
    });
    setSearchTerm(user.nomComplet || `${user.firstname} ${user.lastname}`);
    setShowUserDropdown(false);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      newErrors.amount = "Le montant doit être supérieur à 0";
    }
    
    if (!formData.frais || parseFloat(formData.frais) < 0) {
      newErrors.frais = "Les frais doivent être >= 0";
    }
    
    // Validation du mot de passe
    if (!formData.pass) {
      newErrors.pass = "Le mot de passe est requis";
    } else if (formData.pass.length < 6) {
      newErrors.pass = "Le mot de passe doit contenir au moins 6 caractères";
    }
    
    if (!formData.phone.trim()) {
      newErrors.phone = "Le numéro de téléphone est requis";
    } else if (!/^[0-9+\-\s]+$/.test(formData.phone)) {
      newErrors.phone = "Format de téléphone invalide";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);
    try {
      const submitData: any = {
        amount: parseFloat(formData.amount),
        frais: parseFloat(formData.frais),
        pass: formData.pass, // Le pass est maintenant inclus
        type: formData.type,
        admin: currentAdminId,
        phone: formData.phone,
        ...(selectedUser ? { user: selectedUser.id } : {})
      };
      
      if (initialData?.id) {
        await onSubmit({ ...submitData, id: initialData.id });
      } else {
        await onSubmit(submitData);
      }
      
      handleClose();
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(user => {
    const searchLower = searchTerm.toLowerCase();
    const userName = (user.nomComplet || `${user.firstname} ${user.lastname}`).toLowerCase();
    const userPhone = user.phone.toLowerCase();
    return userName.includes(searchLower) || userPhone.includes(searchLower);
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white">
          <h2 className="text-lg font-bold text-[#1E293B]">{title}</h2>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Type de transaction */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">
              Type de transaction <span className="text-red-400">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, type: TransactionType.DEPOT })}
                className={`p-3 rounded-lg border-2 transition-all ${
                  formData.type === TransactionType.DEPOT
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <ArrowUpRight className="w-4 h-4" />
                  <span className="font-medium">Dépôt</span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, type: TransactionType.RETRAIT })}
                className={`p-3 rounded-lg border-2 transition-all ${
                  formData.type === TransactionType.RETRAIT
                    ? 'border-red-500 bg-red-50 text-red-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <ArrowDownRight className="w-4 h-4" />
                  <span className="font-medium">Retrait</span>
                </div>
              </button>
            </div>
          </div>

          {/* Montant */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">
              Montant <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className={`w-full pl-9 pr-3 py-2 rounded-lg border ${
                  errors.amount ? 'border-red-300' : 'border-gray-200'
                } focus:outline-none focus:border-[#006B3F]`}
                placeholder="Ex: 10000"
              />
            </div>
            {errors.amount && <p className="text-xs text-red-500 mt-1">{errors.amount}</p>}
          </div>

          {/* Frais */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">
              Frais <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="number"
                value={formData.frais}
                onChange={(e) => setFormData({ ...formData, frais: e.target.value })}
                className={`w-full pl-9 pr-3 py-2 rounded-lg border ${
                  errors.frais ? 'border-red-300' : 'border-gray-200'
                } focus:outline-none focus:border-[#006B3F]`}
                placeholder="Ex: 0"
              />
            </div>
            {errors.frais && <p className="text-xs text-red-500 mt-1">{errors.frais}</p>}
          </div>

          {/* Mot de passe - RÉACTIVÉ */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">
              Mot de passe <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="password"
                value={formData.pass}
                onChange={(e) => setFormData({ ...formData, pass: e.target.value })}
                className={`w-full pl-9 pr-3 py-2 rounded-lg border ${
                  errors.pass ? 'border-red-300' : 'border-gray-200'
                } focus:outline-none focus:border-[#006B3F]`}
                placeholder="Mot de passe de confirmation"
              />
            </div>
            {errors.pass && <p className="text-xs text-red-500 mt-1">{errors.pass}</p>}
          </div>

          {/* Champ téléphone avec dropdown */}
          <div ref={dropdownRef} className="relative">
            <label className="block text-xs font-medium text-gray-500 mb-1">
              Numéro du bénéficiaire <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Numéro ou nom de l'utilisateur"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setShowUserDropdown(true);
                  if (!e.target.value) {
                    setFormData({ ...formData, phone: "", user: "" });
                    setSelectedUser(null);
                  }
                }}
                onFocus={() => setShowUserDropdown(true)}
                className={`w-full pl-9 pr-10 py-2 rounded-lg border ${
                  errors.phone ? 'border-red-300' : 'border-gray-200'
                } focus:outline-none focus:border-[#006B3F]`}
                autoComplete="off"
              />
              <button
                type="button"
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1"
              >
                <ChevronDown className="w-4 h-4 text-gray-400" />
              </button>
            </div>
            
            {showUserDropdown && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {filteredUsers.length > 0 ? (
                  filteredUsers.map(user => (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => handleUserSelect(user)}
                      className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-3"
                    >
                      <div className="w-8 h-8 rounded-full bg-[#006B3F]/10 flex items-center justify-center text-xs font-bold text-[#006B3F]">
                        {user.initiales || `${user.firstname?.[0] || ''}${user.lastname?.[0] || ''}`}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {user.nomComplet || `${user.firstname} ${user.lastname}`}
                        </p>
                        <p className="text-xs text-gray-500">{user.phone}</p>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="px-4 py-2 text-sm text-gray-500 text-center">
                    Aucun utilisateur trouvé
                  </div>
                )}
              </div>
            )}
            
            {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
            
            {selectedUser && (
              <div className="mt-2 p-2 bg-green-50 rounded-lg border border-green-100 flex items-center gap-2">
                <User className="w-4 h-4 text-green-600" />
                <span className="text-xs text-green-700">
                  Utilisateur sélectionné : <strong>{selectedUser.nomComplet || `${selectedUser.firstname} ${selectedUser.lastname}`}</strong>
                </span>
              </div>
            )}
          </div>

          {/* Boutons */}
          <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm bg-[#006B3F] text-white rounded-lg hover:bg-[#007a47] transition-colors disabled:opacity-50"
            >
              {loading ? 'Enregistrement...' : initialData ? 'Modifier' : 'Créer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TransactionForm;