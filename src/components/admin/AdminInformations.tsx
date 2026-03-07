import { useState, useEffect, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2, Plus, Edit, Upload, X } from "lucide-react";

// Types
interface Information {
  id: string;
  title: string;
  content: string | null;
  image_url: string | null;
  created_at: string;
  updated_at?: string;
}

// Clé pour le stockage local
const INFORMATIONS_STORAGE_KEY = 'app_informations';

// Données par défaut
const DEFAULT_INFORMATIONS: Information[] = [
  {
    id: '1',
    title: 'Bienvenue sur notre plateforme',
    content: 'Découvrez toutes nos fonctionnalités pour parier sur vos matchs préférés en toute sécurité.',
    image_url: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=400&h=300&fit=crop',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString() // 2 jours
  },
  {
    id: '2',
    title: 'Nouveau: Paris combinés',
    content: 'Vous pouvez maintenant combiner plusieurs matchs pour multiplier vos gains !',
    image_url: 'https://images.unsplash.com/photo-1599058917212-d750089bc07e?w=400&h=300&fit=crop',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString() // 1 jour
  },
  {
    id: '3',
    title: 'Maintenance technique',
    content: 'Le site sera en maintenance le dimanche de 2h à 4h du matin.',
    image_url: null,
    created_at: new Date().toISOString()
  }
];

export function AdminInformations() {
  const [informations, setInformations] = useState<Information[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string>("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    image_url: ""
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchInformations();
  }, []);

  // Fonction pour récupérer les informations depuis le localStorage
  const getStoredInformations = (): Information[] => {
    try {
      const stored = localStorage.getItem(INFORMATIONS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
      // Si pas de données stockées, utiliser les valeurs par défaut
      localStorage.setItem(INFORMATIONS_STORAGE_KEY, JSON.stringify(DEFAULT_INFORMATIONS));
      return DEFAULT_INFORMATIONS;
    } catch (error) {
      console.error('Error reading informations from localStorage:', error);
      return DEFAULT_INFORMATIONS;
    }
  };

  // Fonction pour sauvegarder les informations dans le localStorage
  const saveInformationsToStorage = (newInformations: Information[]) => {
    try {
      localStorage.setItem(INFORMATIONS_STORAGE_KEY, JSON.stringify(newInformations));
    } catch (error) {
      console.error('Error saving informations to localStorage:', error);
      throw error;
    }
  };

  const fetchInformations = async () => {
    try {
      // Simuler un délai de chargement
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const storedInformations = getStoredInformations();
      setInformations(storedInformations);
    } catch (error) {
      console.error("Error fetching informations:", error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les informations",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast({
        title: "Erreur",
        description: "Le titre est requis",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // Simuler un délai de sauvegarde
      await new Promise(resolve => setTimeout(resolve, 800));

      const finalImageUrl = uploadedImageUrl || formData.image_url;
      const finalFormData = { 
        title: formData.title.trim(),
        content: formData.content.trim() || null,
        image_url: finalImageUrl || null
      };

      let updatedInformations: Information[];

      if (editingId) {
        // Mise à jour
        updatedInformations = informations.map(info => 
          info.id === editingId 
            ? { 
                ...info, 
                ...finalFormData,
                updated_at: new Date().toISOString()
              }
            : info
        );
        
        toast({
          title: "Succès",
          description: "Information mise à jour avec succès",
        });
      } else {
        // Création
        const newInfo: Information = {
          id: `info_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          ...finalFormData,
          created_at: new Date().toISOString()
        };
        
        updatedInformations = [newInfo, ...informations];
        
        toast({
          title: "Succès",
          description: "Information créée avec succès",
        });
      }

      // Sauvegarder dans le localStorage
      saveInformationsToStorage(updatedInformations);
      setInformations(updatedInformations);

      // Réinitialiser le formulaire
      setFormData({ title: "", content: "", image_url: "" });
      setUploadedImageUrl("");
      setEditingId(null);

    } catch (error) {
      console.error("Error saving information:", error);
      toast({
        title: "Erreur",
        description: "Impossible de sauvegarder l'information",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (info: Information) => {
    setEditingId(info.id);
    setFormData({
      title: info.title,
      content: info.content || "",
      image_url: info.image_url || ""
    });
    setUploadedImageUrl("");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette information ?")) {
      return;
    }

    try {
      // Simuler un délai
      await new Promise(resolve => setTimeout(resolve, 500));

      const updatedInformations = informations.filter(info => info.id !== id);
      
      // Sauvegarder dans le localStorage
      saveInformationsToStorage(updatedInformations);
      setInformations(updatedInformations);

      toast({
        title: "Succès",
        description: "Information supprimée avec succès",
      });

    } catch (error) {
      console.error("Error deleting information:", error);
      toast({
        title: "Erreur",
        description: "Impossible de supprimer l'information",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({ title: "", content: "", image_url: "" });
    setUploadedImageUrl("");
    setEditingId(null);
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner un fichier image valide",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Erreur",
        description: "L'image ne doit pas dépasser 5MB",
        variant: "destructive",
      });
      return;
    }

    setUploadingImage(true);

    try {
      // Simuler un upload d'image (dans une vraie app, on utiliserait une API)
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Créer une URL locale pour prévisualisation
      const localImageUrl = URL.createObjectURL(file);
      
      // Dans un environnement réel, on uploaderait l'image vers un service comme Cloudinary
      // Ici on simule en utilisant une image de placeholder
      const placeholderImages = [
        'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=400&h=300&fit=crop',
        'https://images.unsplash.com/photo-1599058917212-d750089bc07e?w=400&h=300&fit=crop',
        'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=400&h=300&fit=crop',
        'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=400&h=300&fit=crop',
      ];
      
      // Sélectionner une image aléatoire pour simuler l'upload
      const randomImage = placeholderImages[Math.floor(Math.random() * placeholderImages.length)];
      
      setUploadedImageUrl(randomImage);
      
      toast({
        title: "Succès",
        description: "Image uploadée avec succès (simulation)",
      });

      // Nettoyer l'URL objet
      URL.revokeObjectURL(localImageUrl);

    } catch (error) {
      console.error('Error uploading image:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'uploader l'image",
        variant: "destructive",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const removeUploadedImage = async () => {
    setUploadedImageUrl("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const formatLocalDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Date invalide';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-pulse text-muted-foreground">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            {editingId ? "Modifier l'information" : "Créer une nouvelle information"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="title" className="block text-sm font-medium mb-2">
                Titre *
              </label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Titre de l'information"
                required
              />
            </div>

            <div>
              <label htmlFor="content" className="block text-sm font-medium mb-2">
                Contenu
              </label>
              <Textarea
                id="content"
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="Contenu de l'information"
                rows={4}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Image
              </label>
              <div className="space-y-3">
                {/* Upload Section */}
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    {uploadingImage ? "Upload en cours..." : "Uploader une image"}
                  </Button>
                  {uploadedImageUrl && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={removeUploadedImage}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                {/* Preview uploaded image */}
                {uploadedImageUrl && (
                  <div className="border rounded-lg p-2 w-fit">
                    <img
                      src={uploadedImageUrl}
                      alt="Preview"
                      className="w-32 h-32 object-cover rounded"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Image uploadée</p>
                  </div>
                )}

                {/* Alternative URL input */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">ou</span>
                  </div>
                </div>

                <div>
                  <label htmlFor="image_url" className="block text-sm font-medium mb-2">
                    URL de l'image
                  </label>
                  <Input
                    id="image_url"
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    placeholder="https://example.com/image.jpg"
                    type="url"
                    disabled={!!uploadedImageUrl}
                  />
                  {uploadedImageUrl && (
                    <p className="text-xs text-muted-foreground mt-1">
                      L'image uploadée sera utilisée au lieu de cette URL
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Sauvegarde..." : editingId ? "Mettre à jour" : "Créer"}
              </Button>
              {editingId && (
                <Button type="button" variant="outline" onClick={resetForm}>
                  Annuler
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Informations existantes</CardTitle>
        </CardHeader>
        <CardContent>
          {informations.length === 0 ? (
            <p className="text-muted-foreground">Aucune information trouvée</p>
          ) : (
            <div className="space-y-4">
              {informations.map((info) => (
                <div key={info.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold">{info.title}</h3>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEdit(info)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(info.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {info.content && (
                    <p className="text-sm text-muted-foreground mb-2">
                      {info.content.substring(0, 150)}
                      {info.content.length > 150 ? "..." : ""}
                    </p>
                  )}
                  {info.image_url && (
                    <div className="mt-2">
                      <img
                        src={info.image_url}
                        alt={info.title}
                        className="w-32 h-24 object-cover rounded border"
                      />
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground mt-2 space-y-1">
                    <p>Créé le: {formatLocalDate(info.created_at)}</p>
                    {info.updated_at && (
                      <p>Modifié le: {formatLocalDate(info.updated_at)}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="text-xs text-muted-foreground text-center">
        <p>Les informations sont stockées localement dans votre navigateur</p>
        <p>Total: {informations.length} information(s)</p>
      </div>
    </div>
  );
}