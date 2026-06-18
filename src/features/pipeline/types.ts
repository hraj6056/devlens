export type GitHubRepo = {
  id: number;
  fullName: string;
  name: string;
  owner: string;
  private: boolean;
  defaultBranch: string;
  updatedAt: string;
  language: string | null;
  stars: number;
};

export type GitHubPR = {
  id: number;
  number: number;
  title: string;
  author: string;
  headRef: string;
  baseRef: string;
  draft: boolean;
  url: string;
  createdAt: string;
};
