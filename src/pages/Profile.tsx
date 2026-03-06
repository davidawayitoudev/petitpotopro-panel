import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, User, Phone, Mail, Lock } from "lucide-react";
import { api } from "@/lib/api";
import Header from "@/components/Header";
import { useAuth } from "@/contexts/AuthContext";
import { WalletProvider } from "@/contexts/WalletContext";
import { Navigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const Profile = () => {
  const {
    user,
    signOut
  } = useAuth();
  const {
    toast
  } = useToast();

  // Initialize all state hooks first
  const { loading: authLoading } = useAuth();
  const [updating, setUpdating] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [hasPhoneChanges, setHasPhoneChanges] = useState(false);
  const [hasPasswordChanges, setHasPasswordChanges] = useState(false);

  // All useEffect hooks with proper dependencies
  useEffect(() => {
    if (user) {
      // Initialiser le numéro de téléphone à partir de l'objet utilisateur dans le contexte d'authentification
      setPhoneNumber(user.phone ? user.phone.replace(/^\+?228/, '') : '');
    }
  }, [user]);

  useEffect(() => {
    setHasPhoneChanges(user ? `+228${phoneNumber.replace(/\s/g, '')}` !== user.phone : false);
  }, [phoneNumber, user]);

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

  const updatePhone = async () => {
    if (!user) return;
    const cleanPhone = phoneNumber.replace(/\s+/g, '');
    const fullPhoneNumber = `+228${cleanPhone}`;

    if (!validatePhoneNumber(cleanPhone)) {
      toast({
        title: "Erreur",
        description: "Le numéro de téléphone doit commencer par 7 ou 9 et contenir 8 chiffres (ex: 90 08 75 74).",
        variant: "destructive"
      });
      return;
    }

    setUpdating(true);
    try {
      // Utiliser le nouvel endpoint de l'API pour mettre à jour l'utilisateur
      // L'API attend l'ID de l'utilisateur dans le corps pour PATCH /users/update
      await api.patch('/users/update', {
        id: user.id,
        phone: fullPhoneNumber
      });

      toast({
        title: "Succès",
        description: "Numéro de téléphone mis à jour. Veuillez vous reconnecter pour voir les changements."
      });
      
      setHasPhoneChanges(false);

    } catch (error: any) {
      console.error('Erreur lors de la mise à jour du téléphone:', error);
      toast({
        title: "Erreur",
        description: error.response?.data?.message || "Impossible de mettre à jour le numéro de téléphone.",
        variant: "destructive"
      });
    } finally {
      setUpdating(false);
    }
  };

  const updatePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast({
        title: "Erreur",
        description: "Les mots de passe ne correspondent pas.",
        variant: "destructive"
      });
      return;
    }
    if (newPassword.length < 6) {
      toast({
        title: "Erreur",
        description: "Le mot de passe doit contenir au moins 6 caractères.",
        variant: "destructive"
      });
      return;
    }
    setUpdating(true);

    if (!user) return;

    try {
      // L'API attend multipart/form-data pour le changement de mot de passe
      const formData = new FormData();
      formData.append('id', user.id);
      formData.append('oldpass', currentPassword);
      formData.append('newpass', newPassword);
      formData.append('confirm', confirmPassword);

      await api.post('/users/change-pass', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast({
        title: "Succès",
        description: "Mot de passe mis à jour avec succès. Vous pourriez être déconnecté."
      });
    } catch (error: any) {
      console.error('Erreur lors de la mise à jour du mot de passe:', error);
      toast({
        title: "Erreur",
        description: error.response?.data?.message || "Impossible de mettre à jour le mot de passe.",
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
      console.error('Erreur lors de la déconnexion:', error);
      toast({
        title: "Erreur",
        description: "Impossible de se déconnecter.",
        variant: "destructive"
      });
    }
  };

  if (authLoading) {
    return <WalletProvider>
        <div className="min-h-screen bg-background">
          <Header />
          <div className="container mx-auto px-4 py-6">
            <div className="flex items-center justify-center">
              <div className="text-center">Chargement...</div>
            </div>
          </div>
        </div>
      </WalletProvider>;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return <WalletProvider>
      <div className="min-h-screen bg-background pb-24 animate-in fade-in duration-500">
        <Header />
        <div className="container mx-auto px-4 py-6">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 border-2 border-primary/10">
                <AvatarImage src={user?.user_metadata?.avatar_url} />
                <AvatarFallback className="bg-primary/10 text-primary text-xl font-bold">
                  {user?.firstname?.[0]?.toUpperCase() || 'U'}
                  {user?.lastname?.[0]?.toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  {user?.firstname || 'Utilisateur'} {user?.lastname}
                </h1>
                <p className="text-sm text-muted-foreground">
                  Mon Profil
                </p>
              </div>
            </div>

            {/* User Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Informations personnelles
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Prénom</Label>
                    <div className="text-muted-foreground">
                      {user?.firstname || 'Non renseigné'}
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Nom</Label>
                    <div className="text-muted-foreground">
                      {user?.lastname || 'Non renseigné'}
                    </div>
                  </div>
                </div>
                
                <div>
                  <Label className="flex items-center gap-2 text-sm font-medium">
                    <Phone className="h-4 w-4" />
                    Téléphone
                  </Label>
                  <div className="text-muted-foreground">
                    {user.phone ? user.phone : 'Non renseigné'}
                  </div>
                </div>
                
                <div>
                  <Label className="flex items-center gap-2 text-sm font-medium">
                    <Mail className="h-4 w-4" />
                    Email
                  </Label>
                  <div className="text-muted-foreground">{user?.email}</div>
                </div>
              </CardContent>
            </Card>

            {/* Phone Number */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Phone className="h-5 w-5" />
                  Numéro de téléphone
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="phone">Nouveau numéro de téléphone</Label>
                  <Input id="phone" type="tel" value={phoneNumber} onChange={handlePhoneChange} placeholder="XX XX XX XX" maxLength={11} disabled={updating} />
                  
                </div>
                
                <Button onClick={updatePhone} disabled={!hasPhoneChanges || updating} className="w-full md:w-auto">
                  {updating ? "Mise à jour..." : "Mettre à jour le téléphone"}
                </Button>
              </CardContent>
            </Card>

            {/* Password Change */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lock className="h-5 w-5" />
                  Changer le mot de passe
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="current-password">Mot de passe actuel</Label>
                  <div className="relative">
                    <Input id="current-password" type={showCurrentPassword ? "text" : "password"} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="Votre mot de passe actuel" disabled={updating} required />
                    <Button type="button" variant="ghost" size="sm" className="absolute right-0 top-0 h-full px-3 hover:bg-transparent" onClick={() => setShowCurrentPassword(!showCurrentPassword)}>
                      {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="new-password">Nouveau mot de passe</Label>
                  <div className="relative">
                    <Input id="new-password" type={showNewPassword ? "text" : "password"} value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Minimum 6 caractères" disabled={updating} required />
                    <Button type="button" variant="ghost" size="sm" className="absolute right-0 top-0 h-full px-3 hover:bg-transparent" onClick={() => setShowNewPassword(!showNewPassword)}>
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="confirm-password">Confirmer le nouveau mot de passe</Label>
                  <div className="relative">
                    <Input id="confirm-password" type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Confirmez votre nouveau mot de passe" disabled={updating} required />
                    <Button type="button" variant="ghost" size="sm" className="absolute right-0 top-0 h-full px-3 hover:bg-transparent" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                <Button onClick={updatePassword} disabled={!hasPasswordChanges || updating} className="w-full md:w-auto">
                  {updating ? "Mise à jour..." : "Changer le mot de passe"}
                </Button>
              </CardContent>
            </Card>

            {/* Sign Out */}
            <Card>
              <CardContent className="pt-6">
                <Button onClick={handleSignOut} variant="destructive" className="w-full md:w-auto">
                  Se déconnecter
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </WalletProvider>;
};
export default Profile;