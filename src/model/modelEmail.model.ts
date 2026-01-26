interface ModelEmail {
    id: string;
    subject: string;
    body: string;
    sender: string;
    recipient: string;
    sentAt: Date;
    isRead: boolean;
}