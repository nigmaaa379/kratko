export const limit = 30000;
export const example =
  "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.";
export type Notes = {
  summary: string;
  tasks: { title: string; owner: string | null; deadline: string | null }[];
};
