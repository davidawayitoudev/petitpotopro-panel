import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Mail, Lock, LogOut, Loader2, ShieldCheck, UserCircle2 } from "lucide-react";
import { api } from "@/lib/api";
import Header from "@/components/Header";
import { useAuth } from "@/contexts/AuthContext";
import { WalletProvider } from "@/contexts/WalletContext";
import { Navigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { startSession } from "@/session/session";

const Profile = () => {
  const { user, signOut, updateUser, loading: authLoading } = useAuth();
  const { toast } = useToast();

  const [updating, setUpdating] = useState(false);
  const [updatingProfile, setUpdatingProfile] = useState(false);
  
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [firstname, setFirstname] = useState('');
  const [lastname, setLastname] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [hasProfileChanges, setHasProfileChanges] = useState(false);
  const [hasPasswordChanges, setHasPasswordChanges] = useState(false);

  useEffect(() => {
    if (user) {
      setFirstname(user.firstname || '');
      setLastname(user.lastname || '');
      setEmail(user.email || '');
      setPhoneNumber(user.phone ? user.phone.replace(/^\+?228/, '') : '');
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const phoneChanged = `+228${phoneNumber.replace(/\s/g, '')}` !== user.phone;
    const firstnameChanged = firstname !== (user.firstname || '');
    const lastnameChanged = lastname !== (user.lastname || '');
    const emailChanged = email !== (user.email || '');
    setHasProfileChanges(phoneChanged || firstnameChanged || lastnameChanged || emailChanged);
  }, [firstname, lastname, email, phoneNumber, user]);

  useEffect(() => {
    setHasPasswordChanges(currentPassword.length > 0 && newPassword.length > 0 && confirmPassword.length > 0);
  }, [currentPassword, newPassword, confirmPassword]);

  const validatePhoneNumber = (phone: string): boolean => {
    const togoPhoneRegex = /^[79]\d{7}$/;
    return togoPhoneRegex.test(phone.replace(/\s+/g, ''));
  };

  const formatPhoneNumber = (value: string): string => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
    if (digits.length <= 6) return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4)}`;
    return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)}`;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneNumber(e.target.value);
    setPhoneNumber(formatted);
  };

  const updateProfile = async () => {
    if (!user) return;
    const cleanPhone = phoneNumber.replace(/\s+/g, '');
    const fullPhoneNumber = `+228${cleanPhone}`;

    if (!validatePhoneNumber(cleanPhone)) {
      toast({
        title: "Erreur",
        description: "Le numéro de téléphone doit commencer par 7 ou 9 et contenir 8 chiffres.",
        variant: "destructive"
      });
      return;
    }

    setUpdatingProfile(true);
    try {
      const response = await api.patch('/users/update', {
        id: user.id,
        firstname: firstname,
        lastname: lastname,
        email: email,
        phone: fullPhoneNumber
      });

      // 1. On récupère le nouveau token si ton API le renvoie et on remplace l'ancien
      const newToken = response.data?.accessToken || response.data?.token || response.data?.data?.accessToken;
      if (newToken) {
        localStorage.setItem('auth_token', newToken);
        startSession();
      }
      updateUser({
        firstname,
        lastname,
        email,
        phone: fullPhoneNumber,
      });

      toast({
        title: "Succès",
        description: "Profil mis à jour avec succès."
      });
      
      setHasProfileChanges(false);
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.response?.data?.message || "Impossible de mettre à jour le profil.",
        variant: "destructive"
      });
    } finally {
      setUpdatingProfile(false);
    }
  };

  const updatePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast({ title: "Erreur", description: "Les mots de passe ne correspondent pas.", variant: "destructive" });
      return;
    }
    if (newPassword.length < 6) {
      toast({ title: "Erreur", description: "Le mot de passe doit contenir au moins 6 caractères.", variant: "destructive" });
      return;
    }
    
    setUpdating(true);
    if (!user) return;

    try {
      const formData = new FormData();
      formData.append('id', String(user.id));
      formData.append('oldpass', currentPassword);
      formData.append('newpass', newPassword);
      formData.append('confirm', confirmPassword);

      await api.post('/users/change-pass', formData);

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast({
        title: "Succès",
        description: "Mot de passe mis à jour avec succès."
      });
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.response?.data?.message || "Mot de passe actuel incorrect.",
        variant: "destructive"
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      toast({ title: "Erreur", description: "Impossible de se déconnecter.", variant: "destructive" });
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
        <p className="text-gray-500 font-medium">Chargement de votre profil...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <WalletProvider>
      <div className="min-h-screen bg-background pb-24 font-sans animate-in fade-in duration-500">
        <Header showBack title="Mon Compte" subtitle="Paramètres du profil" />
        
        <main className="container mx-auto px-4 py-6">
          <div className="max-w-xl mx-auto space-y-6">
            
            {/* HERO HEADER PROFIL */}
            <div className="bg-gradient-to-br from-primary to-primary-hover rounded-[2rem] p-8 text-white shadow-xl relative overflow-hidden flex flex-col items-center text-center">
              <div className="absolute -right-4 -top-4 w-32 h-32 bg-white opacity-5 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-blue-500 opacity-10 rounded-full blur-3xl"></div>
              
              <div className="relative z-10">
                <Avatar className="h-24 w-24 border-4 border-white/20 shadow-xl mb-4 mx-auto">
                  <AvatarImage src={(user as any)?.user_metadata?.avatar_url || (user as any)?.avatar_url} />
                  <AvatarFallback className="bg-white text-primary text-3xl font-black">
                    {user?.firstname?.[0]?.toUpperCase() || 'U'}
                    {user?.lastname?.[0]?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                
                <h1 className="text-2xl font-black tracking-tight mb-1">
                  {user?.firstname || 'Utilisateur'} <span className="uppercase">{user?.lastname}</span>
                </h1>
                
                <div className="flex items-center justify-center gap-2 text-blue-200 text-sm font-medium">
                  <Mail className="w-4 h-4" />
                  {user?.email}
                </div>
              </div>
            </div>

            {/* SECTIONS DE PARAMÈTRES */}
            <div className="space-y-4">
              
              {/* Informations Personnelles  */}
              <Card className="border-none shadow-sm rounded-3xl overflow-hidden">
                <div className="bg-gray-50 px-6 py-4 border-b border-gray-100 flex items-center gap-2">
                  <UserCircle2 className="w-5 h-5 text-gray-500" />
                  <h2 className="font-bold text-gray-900">Informations personnelles</h2>
                </div>
                <CardContent className="p-6 space-y-5">
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Prénom</Label>
                      <Input 
                        value={firstname}
                        onChange={e => setFirstname(e.target.value)}
                        disabled={updatingProfile}
                        className="h-12 bg-white border-gray-200 rounded-xl font-medium focus-visible:ring-green-500 focus-visible:border-green-500"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Nom</Label>
                      <Input 
                        value={lastname}
                        onChange={e => setLastname(e.target.value)}
                        disabled={updatingProfile}
                        className="h-12 bg-white border-gray-200 rounded-xl font-medium focus-visible:ring-green-500 focus-visible:border-green-500"
                      />
                    </div>
                  </div>

                  <div>
                    <Label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Adresse Email</Label>
                    <Input 
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      disabled={updatingProfile}
                      className="h-12 bg-white border-gray-200 rounded-xl font-medium focus-visible:ring-green-500 focus-visible:border-green-500"
                    />
                  </div>

                  {/* Champ modifiable avec séparation visuelle */}
                  <div className="pt-2">
                    <Label htmlFor="phone" className="text-xs font-bold text-gray-500 uppercase mb-2 block">Numéro de téléphone</Label>
                    <div className="relative">
                      <div className="absolute left-0 top-0 h-full px-4 flex items-center justify-center bg-gray-100 border border-r-0 border-gray-200 rounded-l-xl text-gray-600 font-bold text-sm">
                        +228
                      </div>
                      <Input 
                        id="phone" 
                        type="tel" 
                        value={phoneNumber} 
                        onChange={handlePhoneChange} 
                        placeholder="XX XX XX XX" 
                        maxLength={11} 
                        disabled={updatingProfile} 
                        className="pl-[70px] h-12 bg-white border-gray-200 rounded-xl font-bold text-lg focus-visible:ring-green-500 focus-visible:border-green-500"
                      />
                    </div>
                  </div>
                  
                  <Button 
                    onClick={updateProfile} 
                    disabled={!hasProfileChanges || updatingProfile} 
                    className={`w-full h-12 rounded-xl font-bold transition-all ${hasProfileChanges ? 'bg-primary hover:bg-primary-hover text-white shadow-md' : 'bg-gray-100 text-gray-400'}`}
                  >
                    {updatingProfile ? <Loader2 className="w-5 h-5 animate-spin" /> : "Mettre à jour mes informations"}
                  </Button>
                </CardContent>
              </Card>

              {/* Sécurité / Mot de passe */}
              <Card className="border-none shadow-sm rounded-3xl overflow-hidden">
                <div className="bg-gray-50 px-6 py-4 border-b border-gray-100 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-gray-500" />
                  <h2 className="font-bold text-gray-900">Sécurité</h2>
                </div>
                <CardContent className="p-6 space-y-4">
                  <div>
                    <Label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Mot de passe actuel</Label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input 
                        type={showCurrentPassword ? "text" : "password"} 
                        value={currentPassword} 
                        onChange={e => setCurrentPassword(e.target.value)} 
                        placeholder="••••••••" 
                        disabled={updating} 
                        className="pl-10 h-12 bg-white border-gray-200 rounded-xl font-medium focus-visible:ring-green-500 focus-visible:border-green-500"
                      />
                      <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" onClick={() => setShowCurrentPassword(!showCurrentPassword)}>
                        {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Nouveau</Label>
                      <div className="relative">
                        <Input 
                          type={showNewPassword ? "text" : "password"} 
                          value={newPassword} 
                          onChange={e => setNewPassword(e.target.value)} 
                          placeholder="Min. 6 caractères" 
                          disabled={updating} 
                          className="h-12 bg-white border-gray-200 rounded-xl font-medium focus-visible:ring-green-500 focus-visible:border-green-500"
                        />
                        <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" onClick={() => setShowNewPassword(!showNewPassword)}>
                          {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Confirmer</Label>
                      <div className="relative">
                        <Input 
                          type={showConfirmPassword ? "text" : "password"} 
                          value={confirmPassword} 
                          onChange={e => setConfirmPassword(e.target.value)} 
                          placeholder="Répétez le mot de passe" 
                          disabled={updating} 
                          className="h-12 bg-white border-gray-200 rounded-xl font-medium focus-visible:ring-green-500 focus-visible:border-green-500"
                        />
                        <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <Button 
                    onClick={updatePassword} 
                    disabled={!hasPasswordChanges || updating} 
                    className={`w-full mt-2 h-12 rounded-xl font-bold transition-all ${hasPasswordChanges ? 'bg-primary hover:bg-primary-hover text-white shadow-md' : 'bg-gray-100 text-gray-400'}`}
                  >
                    {updating ? <Loader2 className="w-5 h-5 animate-spin" /> : "Modifier le mot de passe"}
                  </Button>
                </CardContent>
              </Card>

              {/* Zone Dangereuse */}
              <div className="pt-6 pb-2">
                <Button 
                  onClick={handleSignOut} 
                  variant="ghost" 
                  className="w-full h-14 rounded-2xl text-red-500 hover:text-red-600 hover:bg-red-50 font-bold text-base flex items-center justify-center gap-2 border border-red-100 shadow-sm bg-white"
                >
                  <LogOut className="w-5 h-5" />
                  Se déconnecter
                </Button>
              </div>

            </div>
          </div>
        </main>
      </div>
    </WalletProvider>
  );
};

export default Profile;