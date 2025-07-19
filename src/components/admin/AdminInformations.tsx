import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2, Plus, Edit } from "lucide-react";
import { Tables } from "@/integrations/supabase/types";
import { formatTogoLocalDate } from "@/lib/dateUtils";

type Information = Tables<"informations">;

export function AdminInformations() {
  const [informations, setInformations] = useState<Information[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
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
      const { data, error } = await supabase
        .from("informations")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setInformations(data || []);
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
      if (editingId) {
        const { error } = await supabase
          .from("informations")
          .update(formData)
          .eq("id", editingId);

        if (error) throw error;
        toast({
          title: "Succès",
          description: "Information mise à jour avec succès",
        });
      } else {
        const { error } = await supabase
          .from("informations")
          .insert([formData]);

        if (error) throw error;
        toast({
          title: "Succès",
          description: "Information créée avec succès",
        });
      }

      setFormData({ title: "", content: "", image_url: "" });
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
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette information ?")) {
      return;
    }

    try {
      const { error } = await supabase
        .from("informations")
        .delete()
        .eq("id", id);

      if (error) throw error;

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
    setEditingId(null);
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
              <label htmlFor="image_url" className="block text-sm font-medium mb-2">
                URL de l'image
              </label>
              <Input
                id="image_url"
                value={formData.image_url}
                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                placeholder="https://example.com/image.jpg"
                type="url"
              />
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
                  {info.image_url && (
                    <img
                      src={info.image_url}
                      alt={info.title}
                      className="w-20 h-20 object-cover rounded"
                    />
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