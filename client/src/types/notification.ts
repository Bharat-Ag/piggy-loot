export interface Notification {
  id: string;
  type: "JAR_OVERDUE" | "JAR_DUE_SOON";
  walletId?: string;
  message: string;
  read: boolean;
  createdAt: string;
}
