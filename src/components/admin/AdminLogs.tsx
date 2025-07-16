import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FileText, Search, RefreshCw } from 'lucide-react';

export const AdminLogs: React.FC = () => {
  const { toast } = useToast();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('admin_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      setLogs(data || []);
    } catch (error) {
      console.error('Error loading admin logs:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les logs d'administration",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => 
    log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (log.details && JSON.stringify(log.details).toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const formatDetails = (details: any) => {
    if (!details) return 'N/A';
    try {
      return JSON.stringify(details, null, 2);
    } catch {
      return 'Données invalides';
    }
  };

  const getActionTypeColor = (action: string) => {
    if (action.includes('Créé') || action.includes('Created')) return 'default';
    if (action.includes('Mis à jour') || action.includes('Updated')) return 'secondary';
    if (action.includes('Supprimé') || action.includes('Deleted')) return 'destructive';
    if (action.includes('Envoyé') || action.includes('Sent')) return 'outline';
    return 'secondary';
  };

  if (loading) {
    return <div className="p-6 text-center">Chargement des logs...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FileText className="h-5 w-5" />
              <span>Logs d'Administration</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-2">
                <Search className="h-4 w-4" />
                <Input
                  placeholder="Rechercher dans les actions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-64"
                />
              </div>
              <Button onClick={loadLogs} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead>Administrateur</TableHead>
                <TableHead>Détails</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <Badge variant={getActionTypeColor(log.action)}>
                      {log.action}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-mono">
                      {log.admin_user_id.slice(0, 8)}...
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-xs">
                      {log.details ? (
                        <details className="cursor-pointer">
                          <summary className="text-sm text-muted-foreground hover:text-foreground">
                            Voir les détails
                          </summary>
                          <pre className="text-xs mt-2 p-2 bg-muted rounded overflow-auto max-h-32">
                            {formatDetails(log.details)}
                          </pre>
                        </details>
                      ) : (
                        <span className="text-sm text-muted-foreground">Aucun détail</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <div>{new Date(log.created_at).toLocaleDateString('fr-FR')}</div>
                      <div className="text-muted-foreground">
                        {new Date(log.created_at).toLocaleTimeString('fr-FR')}
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          
          {filteredLogs.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              {searchTerm ? 'Aucun log trouvé' : 'Aucun log d\'administration'}
            </div>
          )}
          
          {logs.length > 0 && (
            <div className="mt-4 text-sm text-muted-foreground text-center">
              Affichage des {filteredLogs.length} derniers logs 
              {searchTerm && ` correspondant à "${searchTerm}"`}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};