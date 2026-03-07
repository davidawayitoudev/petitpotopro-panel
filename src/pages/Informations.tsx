// import { useState, useEffect } from "react";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { supabase } from "@/integrations/supabase/client";
// import Header from "@/components/Header";
// import { useAuth } from "@/contexts/AuthContext";
// import { WalletProvider } from "@/contexts/WalletContext";
// import { Navigate } from "react-router-dom";

// interface Information {
//   id: string;
//   title: string;
//   content: string;
//   image_url?: string;
//   created_at: string;
// }

// const Informations = () => {
//   const { user } = useAuth();
//   const [informations, setInformations] = useState<Information[]>([]);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     fetchInformations();
//   }, []);

//   const fetchInformations = async () => {
//     try {
//       const { data, error } = await supabase
//         .from('informations')
//         .select('*')
//         .order('created_at', { ascending: false });

//       if (error) throw error;
//       setInformations(data || []);
//     } catch (error) {
//       console.error('Erreur lors du chargement des informations:', error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   if (!user) {
//     return <Navigate to="/auth" replace />;
//   }

//   return (
//     <WalletProvider>
//       <div className="min-h-screen bg-background">
//         <Header />
//         <div className="container mx-auto px-4 py-6">
//           <div className="max-w-4xl mx-auto">
//             <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-6">
//               Informations Zemoz
//             </h1>
            
//             {loading ? (
//               <div className="space-y-4">
//                 {[...Array(4)].map((_, i) => (
//                   <Card key={i} className="animate-pulse">
//                     <CardHeader>
//                       <div className="h-6 bg-muted rounded w-1/3"></div>
//                     </CardHeader>
//                     <CardContent>
//                       <div className="space-y-2">
//                         <div className="h-4 bg-muted rounded"></div>
//                         <div className="h-4 bg-muted rounded w-3/4"></div>
//                       </div>
//                     </CardContent>
//                   </Card>
//                 ))}
//               </div>
//             ) : (
//               <div className="space-y-6">
//                 {informations.map((info) => (
//                   <Card key={info.id} className="shadow-md hover:shadow-lg transition-shadow">
//                     <CardHeader>
//                       <CardTitle className="text-lg md:text-xl text-primary">
//                         {info.title}
//                       </CardTitle>
//                     </CardHeader>
//                     <CardContent>
//                       {info.image_url && (
//                         <div className="mb-4">
//                           <img
//                             src={info.image_url}
//                             alt={info.title}
//                             className="w-full max-h-64 object-contain rounded-md"
//                           />
//                         </div>
//                       )}
//                       <p className="text-muted-foreground leading-relaxed">
//                         {info.content}
//                       </p>
//                     </CardContent>
//                   </Card>
//                 ))}
                
//                 {informations.length === 0 && (
//                   <Card>
//                     <CardContent className="text-center py-12">
//                       <p className="text-muted-foreground">
//                         Aucune information disponible pour le moment.
//                       </p>
//                     </CardContent>
//                   </Card>
//                 )}
//               </div>
//             )}
//           </div>
//         </div>
//       </div>
//     </WalletProvider>
//   );
// };

// export default Informations;