export type Subject = {
  id: string;
  name: string;
};

export type Homework = {
  id: string;
  title: string;
  content: string;
  dueAt: string;
  subject: Subject;
  createdAt?: string;
  updatedAt?: string;
  archivedAt?: string | null;
};
