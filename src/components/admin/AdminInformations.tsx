import { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2, Plus, Edit, Upload, X } from "lucide-react";
import { Tables } from "@/integrations/supabase/types";
import { formatTogoLocalDate } from "@/lib/dateUtils";

type Information = Tables<"informations">;

export function AdminInformations() {
  const [informations, setInformations] = useState<Information[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string>("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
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

  const fetchInformations = async () => {
    try {
      const { data } = await api.get("/infos");

      // Map API response to component state
      const mappedInfos = (data || []).map((info: any) => ({
        id: info.id,
        title: info['titre de la Info'],
        content: info['description de la Info'],
        image_url: info.image,
        created_at: new Date().toISOString() // API doesn't seem to return date
      }));
      setInformations(mappedInfos);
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
      const formDataToSend = new FormData();
      formDataToSend.append('titre de la Info', formData.title);
      formDataToSend.append('description de la Info', formData.content);
      
      if (selectedFile) {
        formDataToSend.append('image', selectedFile);
      }

      if (editingId) {
        formDataToSend.append('id', editingId);
        await api.patch('/infos', formDataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast({
          title: "Succès",
          description: "Information mise à jour avec succès",
        });
      } else {
        await api.post('/infos', formDataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast({
          title: "Succès",
          description: "Information créée avec succès",
        });
      }

      setFormData({ title: "", content: "", image_url: "" });
      setUploadedImageUrl("");
      setSelectedFile(null);
      setEditingId(null);
      fetchInformations();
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
      await api.delete(`/infos/${id}`);

      toast({
        title: "Succès",
        description: "Information supprimée avec succès",
      });
      fetchInformations();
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
    setSelectedFile(null);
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

    setSelectedFile(file);
    setUploadedImageUrl(URL.createObjectURL(file));
  };

  const removeUploadedImage = async () => {
    setUploadedImageUrl("");
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  if (isLoading) {
    return <div>Chargement...</div>;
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
                    Sélectionner une image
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
                <div key={info.id} className="border rounded-lg p-4">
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
                  {(info.image_url || uploadedImageUrl) && (
                    <div className="mt-2">
                      <img
                        src={info.image_url}
                        alt={info.title}
                        className="w-32 h-24 object-cover rounded border"
                      />
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground mt-2">
                    Créé le: {formatTogoLocalDate(info.created_at)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}