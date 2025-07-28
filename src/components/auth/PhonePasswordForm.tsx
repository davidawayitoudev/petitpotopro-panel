import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff, Phone, CheckCircle, AlertCircle } from 'lucide-react';

interface PhonePasswordFormProps {
  onNext: (phoneNumber: string, password: string) => void;
  loading?: boolean;
}

export const PhonePasswordForm: React.FC<PhonePasswordFormProps> = ({ onNext, loading = false }) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const formatPhoneNumber = (value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
    if (digits.length <= 6) return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4)}`;
    return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)}`;
  };

  const validateTogoPhone = (phone: string) => {
    const digits = phone.replace(/\s/g, '');
    return /^[79][0-9]{7}$/.test(digits);
  };

  const handlePhoneChange = (value: string) => {
    setPhoneNumber(formatPhoneNumber(value));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFormValid) {
      const fullPhoneNumber = `+228${phoneNumber.replace(/\s/g, '')}`;
      onNext(fullPhoneNumber, password);
    }
  };

  const isPhoneValid = validateTogoPhone(phoneNumber);
  const isPasswordValid = password.length >= 6;
  const isConfirmPasswordValid = confirmPassword === password && confirmPassword.length > 0;
  const isFormValid = isPhoneValid && isPasswordValid && isConfirmPasswordValid;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="phone">Numéro de téléphone (Togo) *</Label>
          <div className="relative">
            <div className="absolute left-3 top-3 flex items-center">
              <Phone className="w-4 h-4 text-muted-foreground mr-2" />
              <span className="text-sm text-muted-foreground">+228</span>
            </div>
            <Input
              id="phone"
              type="tel"
              value={phoneNumber}
              onChange={(e) => handlePhoneChange(e.target.value)}
              placeholder="90 08 75 74"
              className="pl-20 pr-10"
              maxLength={11}
              required
            />
            <div className="absolute right-3 top-3">
              {isPhoneValid ? (
                <CheckCircle className="w-4 h-4 text-green-500" />
              ) : phoneNumber.length > 0 ? (
                <AlertCircle className="w-4 h-4 text-red-500" />
              ) : null}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Format: commence par 7 ou 9, 8 chiffres au total
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Mot de passe *</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 caractères"
              className="pr-10"
              required
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </Button>
          </div>
          <div className="flex items-center gap-2">
            {isPasswordValid ? (
              <CheckCircle className="w-4 h-4 text-green-500" />
            ) : password.length > 0 ? (
              <AlertCircle className="w-4 h-4 text-red-500" />
            ) : null}
            <p className="text-xs text-muted-foreground">
              Le mot de passe doit contenir au moins 6 caractères
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirmation du mot de passe *</Label>
          <div className="relative">
            <Input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirmez votre mot de passe"
              className="pr-10"
              required
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </Button>
          </div>
          <div className="flex items-center gap-2">
            {isConfirmPasswordValid ? (
              <CheckCircle className="w-4 h-4 text-green-500" />
            ) : confirmPassword.length > 0 ? (
              <AlertCircle className="w-4 h-4 text-red-500" />
            ) : null}
            <p className="text-xs text-muted-foreground">
              Les mots de passe doivent être identiques
            </p>
          </div>
        </div>
      </div>

      <Button 
        type="submit" 
        className="w-full" 
        disabled={!isFormValid || loading}
      >
        Continuer vers la vérification SMS
      </Button>
    </form>
  );
};