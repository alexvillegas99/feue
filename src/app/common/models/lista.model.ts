// src/app/common/models/lista.model.ts
export type TipoLista = 'ASO' | 'ORG';

export interface Lista {
  _id: string;
  nombre: string;
  tipo: TipoLista;
  facultad: string | null;     // si tipo === 'ASO'
  organismo: string | null;    // si tipo === 'ORG'
  presidente: string;
  vicepresidente: string;
  bannerUrl: string;
  propuestas: string[];

  createdAt?: string;
  updatedAt?: string;
}
