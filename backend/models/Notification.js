const { v4: uuidv4 } = require("uuid");

class Notification {
  constructor({ title, message, type }) {
    this.id = uuidv4();
    this.title = title;
    this.message = message;
    this.type = type; // "Placement" | "Result" | "Event"
    this.isRead = false;
    this.createdAt = new Date().toISOString();
  }
}

module.exports = Notification;
