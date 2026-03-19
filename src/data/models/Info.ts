// data/models/Info.ts

export interface Info {
  id: string;
  image: string;
  title: string;
  desc: string;
}

export interface InfoDisplay {
  id: string;
  image: string | null;
  title: string;
  desc: string;
}

export function transformInfoForDisplay(info: Info): InfoDisplay {
  return {
    id: info.id,
    image: info.image || null,
    title: info.title,
    desc: info.desc,
  };
}