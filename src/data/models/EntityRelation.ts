export interface EntityRelation {
  id?: string;
  name?: string;
  nom?: string;
  firstname?: string;
  lastname?: string;
  editionName?: string;
  edition?: number;
  phone?: string;
  email?: string;
  organization?: EntityRelation;
  account?: EntityRelation;
}

export type EntityReference = string | EntityRelation | null | undefined;

export const getRelationId = (relation: EntityReference): string | undefined =>
  typeof relation === 'string' ? relation : relation?.id;

export const getRelationName = (relation: EntityReference): string | undefined => {
  if (!relation || typeof relation === 'string') return undefined;
  const personName = [relation.firstname, relation.lastname].filter(Boolean).join(' ').trim();
  if (personName) return personName;
  const name = relation.name || relation.nom;
  if (!name) return undefined;
  return relation.editionName ? `${name} - ${relation.editionName}` : name;
};
