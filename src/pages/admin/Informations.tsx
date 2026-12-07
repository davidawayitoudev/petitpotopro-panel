// pages/admin/AdminInformations.tsx
import { useState, useEffect, useMemo, useRef } from "react";
import {
  Search, Plus, Loader, AlertCircle, MoreVertical,
  Eye, Edit, Trash2, ChevronLeft, ChevronRight,
  ImageIcon, FileText, X, Upload, Info
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { LoadingData } from "@/components/ui/LoadingData";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { useAdminToast } from "@/components/ui/AdminToast";
import { useInformations } from "@/hooks/useAdminQueries";
import infoService from "@/api/services/infoService";
import { InfoDisplay } from "@/data/models/Info";
import { useTournament } from "@/contexts/TournamentContext";
import { StatCard, StatsGrid } from "@/components/admin/StatCard";

const EMPTY_INFOS: InfoDisplay[] = [];

// ============================================
// IMAGE PLACEHOLDER
// ============================================

const InfoImage = ({ src, title }: { src: string | null; title: string }) => {
  if (src) {
    return (
      <img
        src={src}
        alt={title}
        className="w-10 h-10 rounded-lg object-cover border border-gray-100"
      />
    );
  }
  return (
    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/10">
      <ImageIcon className="w-4 h-4 text-primary/50" />
    </div>
  );
};

// ============================================
// MODAL : VOIR DETAIL
// ============================================

const ViewInfoDialog = ({
  isOpen, onClose, info,
}: {
  isOpen: boolean;
  onClose: () => void;
  info: InfoDisplay | null;
}) => {
  if (!info) return null;
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Info className="w-4 h-4 text-primary" />
            Détails de l'information
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          {info.image && (
            <img
              src={info.image}
              alt={info.title}
              className="w-full h-48 object-cover rounded-xl border border-gray-100"
            />
          )}
          <div className="space-y-1">
            <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">Titre</p>
            <p className="font-semibold text-[#1E293B]">{info.title}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">Description</p>
            <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">{info.desc}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// ============================================
// MODAL : CRÉER / MODIFIER
// ============================================

const InfoFormDialog = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  tournoiId,
  mode,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<void>;
  initialData?: InfoDisplay | null;
  tournoiId?: string;
  mode: "create" | "edit";
}) => {
  const toast = useAdminToast();
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle(initialData?.title || "");
      setDesc(initialData?.desc || "");
      setImageFile(null);
      setImagePreview(initialData?.image || null);
    }
  }, [isOpen, initialData]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast.error("Le titre est obligatoire");
      return;
    }
    if (!desc.trim()) {
      toast.error("La description est obligatoire");
      return;
    }
    if (mode === "create" && !imageFile) {
      toast.error("L’image est obligatoire");
      return;
    }
    if (mode === "create" && !tournoiId) {
      toast.error("Aucun tournoi sélectionné pour cette information");
      return;
    }

    const formData = new FormData();
    formData.append("title", title.trim());
    formData.append("desc", desc.trim());
    if (imageFile) formData.append("image", imageFile);
    if (mode === "create" && tournoiId) formData.append("tournoiId", tournoiId);
    if (mode === "edit" && initialData?.id) {
      formData.append("id", initialData.id);
      if (tournoiId) formData.append("tournoiId", tournoiId);
    }

    setSubmitting(true);
    try {
      await onSubmit(formData);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {mode === "create" ? (
              <><Plus className="w-4 h-4 text-primary" /> Nouvelle information</>
            ) : (
              <><Edit className="w-4 h-4 text-primary" /> Modifier l'information</>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Image upload */}
          <div className="space-y-2">
            <Label className="text-xs font-medium text-gray-600 uppercase tracking-wider">
              Image
            </Label>
            {imagePreview ? (
              <div className="relative w-full h-40 rounded-xl overflow-hidden border border-gray-200">
                <img src={imagePreview} alt="preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute top-2 right-2 w-6 h-6 bg-black/60 rounded-full flex items-center justify-center hover:bg-black/80 transition-colors"
                >
                  <X className="w-3 h-3 text-white" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-32 rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-2 hover:border-primary hover:bg-primary/5 transition-colors"
              >
                <Upload className="w-5 h-5 text-gray-400" />
                <span className="text-xs text-gray-400">Cliquer pour uploader une image</span>
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageChange}
            />
          </div>

          {/* Titre */}
          <div className="space-y-2">
            <Label htmlFor="title" className="text-xs font-medium text-gray-600 uppercase tracking-wider">
              Titre <span className="text-red-500">*</span>
            </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Titre de l'information"
              className="text-sm"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="desc" className="text-xs font-medium text-gray-600 uppercase tracking-wider">
              Description <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="desc"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Description de l'information..."
              rows={4}
              className="text-sm resize-none"
            />
          </div>
        </div>

        <DialogFooter className="gap-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={submitting} className="text-sm">
            Annuler
          </Button>
          <Button onClick={handleSubmit} disabled={submitting} className="bg-primary text-white text-sm">
            {submitting ? (
              <><Loader className="w-4 h-4 mr-2 animate-spin" /> Enregistrement...</>
            ) : mode === "create" ? (
              <><Plus className="w-4 h-4 mr-2" /> Créer</>
            ) : (
              <><Edit className="w-4 h-4 mr-2" /> Modifier</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============================================
// MODAL : SUPPRIMER
// ============================================

const DeleteInfoModal = ({
  isOpen,
  onClose,
  onConfirm,
  info,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  info: InfoDisplay | null;
}) => {
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await onConfirm();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <Trash2 className="w-4 h-4" />
            Supprimer l'information
          </DialogTitle>
        </DialogHeader>
        <div className="py-2">
          <p className="text-sm text-gray-600">
            Êtes-vous sûr de vouloir supprimer{" "}
            <span className="font-semibold text-[#1E293B]">"{info?.title}"</span> ?
            Cette action est irréversible.
          </p>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={submitting} className="text-sm">
            Annuler
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={submitting}
            className="bg-red-600 hover:bg-red-700 text-white text-sm"
          >
            {submitting ? (
              <><Loader className="w-4 h-4 mr-2 animate-spin" /> Suppression...</>
            ) : (
              <><Trash2 className="w-4 h-4 mr-2" /> Supprimer</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============================================
// PAGE PRINCIPALE
// ============================================

const AdminInformations = () => {
  const toast = useAdminToast();
  const { activeTournoi } = useTournament();
  const effectiveTournoiId = activeTournoi?.id;

  const { data: queryInfos, isLoading, isError, error, refetch } = useInformations(effectiveTournoiId);
  const infos = queryInfos ?? EMPTY_INFOS;
  const [search, setSearch] = useState("");
  const filteredInfos = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return infos;
    return infos.filter((info) =>
      info.title.toLowerCase().includes(query)
      || info.desc.toLowerCase().includes(query)
    );
  }, [infos, search]);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Modals
  const [selectedInfo, setSelectedInfo] = useState<InfoDisplay | null>(null);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const loadData = () => refetch();

  const totalPages = Math.ceil(filteredInfos.length / itemsPerPage);
  const visiblePage = Math.min(currentPage, Math.max(totalPages, 1));
  const paginatedInfos = filteredInfos.slice(
    (visiblePage - 1) * itemsPerPage,
    visiblePage * itemsPerPage
  );

  const handleView = (info: InfoDisplay) => { setSelectedInfo(info); setShowViewDialog(true); };
  const handleEdit = (info: InfoDisplay) => { setSelectedInfo(info); setShowEditDialog(true); };
  const handleDelete = (info: InfoDisplay) => { setSelectedInfo(info); setShowDeleteModal(true); };

  const handleCreate = async (formData: FormData) => {
    if (!effectiveTournoiId) throw new Error('Aucun tournoi sélectionné pour cette information');
    await infoService.createInfo(formData, effectiveTournoiId);
    toast.success("Information créée avec succès");
    setShowCreateDialog(false);
    await loadData();
  };

  const handleUpdate = async (formData: FormData) => {
    if (!selectedInfo) return;
    await infoService.updateInfo(selectedInfo.id, formData);
    toast.success("Information modifiée avec succès");
    setShowEditDialog(false);
    setSelectedInfo(null);
    await loadData();
  };

  const handleDeleteConfirm = async () => {
    if (!selectedInfo) return;
    await infoService.deleteInfo(selectedInfo.id);
    toast.success("Information supprimée avec succès");
    setShowDeleteModal(false);
    setSelectedInfo(null);
    await loadData();
  };

  // ---- États de chargement / erreur ----
  if (isLoading) {
    return <LoadingData message="Chargement des informations..." />;
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 font-medium mb-2">{error?.message ?? 'Erreur lors du chargement des informations'}</p>
          <Button onClick={() => refetch()} className="bg-primary text-white">Réessayer</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Gestion des Informations</h1>
          <p className="text-sm text-gray-500 mt-1">
            {filteredInfos.length} information{filteredInfos.length !== 1 ? "s" : ""} sur {infos.length}
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)} disabled={!effectiveTournoiId} className="bg-primary text-white">
          <Plus className="w-4 h-4 mr-2" />
          Nouvelle information
        </Button>
      </div>

      {/* Statistiques */}
      <StatsGrid className="sm:grid-cols-3">
        <StatCard label="Total" value={infos.length} icon={<FileText className="h-5 w-5" />} />
        <StatCard label="Avec image" value={infos.filter(i => i.image).length} icon={<ImageIcon className="h-5 w-5" />} accentClassName="bg-emerald-50 text-emerald-600" />
        <StatCard label="Sans image" value={infos.filter(i => !i.image).length} icon={<Info className="h-5 w-5" />} accentClassName="bg-muted text-muted-foreground" />
      </StatsGrid>

      {/* Barre de recherche */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Rechercher une information..."
            className="pl-9 text-sm"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {filteredInfos.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
            <FileText className="w-14 h-14 text-gray-200 mx-auto mb-4" />
            <h3 className="text-base font-semibold text-[#1E293B] mb-1">Aucune information trouvée</h3>
            <p className="text-sm text-gray-400 mb-5">
            {search ? "Aucun résultat pour votre recherche." : "Commencez par créer une première information."}
            </p>
            {search ? (
            <button
                onClick={() => {
                  setSearch("");
                  setCurrentPage(1);
                }}
                className="px-4 py-2 bg-primary text-white text-sm rounded-lg hover:bg-primary/90 transition-colors"
            >
                Réinitialiser
            </button>
            ) : (
            <Button onClick={() => setShowCreateDialog(true)} disabled={!effectiveTournoiId} className="bg-primary text-white text-sm">
                <Plus className="w-4 h-4 mr-2" /> Créer une information
            </Button>
            )}
        </div>
        ) : (
        <>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
            <table className="w-full min-w-[700px]">
                <thead className="bg-gray-50/50">
                <tr>
                    <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Image</th>
                    <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Titre</th>
                    <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Description</th>
                    <th className="text-right py-3 px-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                {paginatedInfos.map((info) => (
                    <tr key={info.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-2.5 px-4">
                        <InfoImage src={info.image} title={info.title} />
                    </td>
                    <td className="py-2.5 px-4">
                        <span className="text-xs font-medium text-[#1E293B] line-clamp-1" title={info.title}>
                        {info.title}
                        </span>
                    </td>
                    <td className="py-2.5 px-4 max-w-xs">
                        <div className="group relative">
                        <p className="text-[11px] text-gray-500 line-clamp-2 leading-relaxed hover:text-gray-700 transition-colors" title={info.desc}>
                            {info.desc}
                        </p>
                        {/* Tooltip optionnel au survol si le texte est trop long */}
                        {info.desc.length > 100 && (
                            <div className="absolute left-0 top-full mt-1 hidden group-hover:block z-10">
                            <div className="bg-gray-900 text-white text-xs rounded-lg p-2 max-w-xs whitespace-normal">
                                {info.desc}
                            </div>
                            </div>
                        )}
                        </div>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                        <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7">
                            <MoreVertical className="w-3.5 h-3.5" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem className="text-xs" onClick={() => handleView(info)}>
                            <Eye className="w-3.5 h-3.5 mr-2" /> Voir détails
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-xs" onClick={() => handleEdit(info)}>
                            <Edit className="w-3.5 h-3.5 mr-2" /> Modifier
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-xs text-destructive" onClick={() => handleDelete(info)}>
                            <Trash2 className="w-3.5 h-3.5 mr-2" /> Supprimer
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                        </DropdownMenu>
                    </td>
                    </tr>
                ))}
                </tbody>
            </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
            <div className="flex items-center justify-between bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-3">
                <p className="text-xs text-gray-500">
                Affichage{" "}
                <span className="font-medium text-[#1E293B]">{(visiblePage - 1) * itemsPerPage + 1}</span>{" "}
                à{" "}
                <span className="font-medium text-[#1E293B]">
                    {Math.min(visiblePage * itemsPerPage, filteredInfos.length)}
                </span>{" "}
                sur{" "}
                <span className="font-medium text-[#1E293B]">{filteredInfos.length}</span>
                </p>
                <div className="flex items-center gap-2">
                <button
                    onClick={() => setCurrentPage(visiblePage - 1)}
                    disabled={visiblePage === 1}
                    className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
                >
                    <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                    <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${
                        visiblePage === page ? "bg-primary text-white" : "text-gray-600 hover:bg-gray-100"
                    }`}
                    >
                    {page}
                    </button>
                ))}
                <button
                    onClick={() => setCurrentPage(visiblePage + 1)}
                    disabled={visiblePage === totalPages}
                    className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
                >
                    <ChevronRight className="w-4 h-4" />
                </button>
                </div>
            </div>
            )}
        </>
        )}

      {/* Modals */}
      <ViewInfoDialog
        isOpen={showViewDialog}
        onClose={() => { setShowViewDialog(false); setSelectedInfo(null); }}
        info={selectedInfo}
      />

      <InfoFormDialog
        isOpen={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onSubmit={handleCreate}
        tournoiId={effectiveTournoiId}
        mode="create"
      />

      <InfoFormDialog
        isOpen={showEditDialog}
        onClose={() => { setShowEditDialog(false); setSelectedInfo(null); }}
        onSubmit={handleUpdate}
        initialData={selectedInfo}
        tournoiId={effectiveTournoiId}
        mode="edit"
      />

      <DeleteInfoModal
        isOpen={showDeleteModal}
        onClose={() => { setShowDeleteModal(false); setSelectedInfo(null); }}
        onConfirm={handleDeleteConfirm}
        info={selectedInfo}
      />
    </div>
  );
};

export default AdminInformations;