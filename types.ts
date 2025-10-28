
export enum Page {
  Login,
  UserDetails,
  Payment,
  Questions,
  Results,
}

export interface UserData {
  name: string;
  company: string;
  email: string;
  phone: string;
}

export interface Answers {
  [key: string]: number;
}

export interface SectionScores {
  [key: string]: number;
}

export interface QuestionsData {
  [domain: string]: {
    [tier: string]: string[];
  };
}