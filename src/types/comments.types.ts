/**
 * Comments Types
 * Types for activity comments API (PullCommentsByFilter, PushActivityComment)
 */

export interface ICommentDocument {
  id?: string;
  docfile: string;
  docname: string;
  contentyype: string;
}

/**
 * Dynamic filter parameters for storing/retrieving comments by various reference IDs
 * e.g., { quotationid: "QT001", proposalid: "PP001" }
 */
export type CommentFilterParam = Record<string, string | undefined>;

export interface ISaveCommentPayload {
  comments: string;
  createdby: string;
  lstdocument?: ICommentDocument[];
  filterparam: CommentFilterParam;
}

export interface ISaveCommentResponse {
  id: string;
  comments: string;
  createdBy: string;
  createdOn: string;
  activityScheduleId: string;
  lstdocument?: ICommentDocument[];
}

export interface IGetCommentsResponse {
  statusCode: number;
  statusMsg: string;
  response: IComment[];
  message: string[];
}

export interface IComment {
  id: string;
  comments: string;
  activityscheduleid: string | null;
  createdby: string;
  createdon: string;
  updatedby: string | null;
  updatedon: string;
  lstdocument: ICommentDocument[];
  filterparam: CommentFilterParam;
}
