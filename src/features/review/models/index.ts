import { Review } from "./Review";
import { ReviewComment } from "./ReviewComment";
import { Application } from "../../application/models/Application";
import { ValidationIssue } from "../../validation/models/ValidationIssue";
import { User } from "../../auth/models/User";

Application.hasMany(Review, {
    as: "reviews",
    foreignKey: "applicationId",
    onDelete: "CASCADE",
});
Review.belongsTo(Application, {
    as: "application",
    foreignKey: "applicationId",
});

User.hasMany(Review, {
    as: "reviewsGiven",
    foreignKey: "reviewerId",
    onDelete: "RESTRICT",
});
Review.belongsTo(User, {
    as: "reviewer",
    foreignKey: "reviewerId",
});

Application.hasMany(ReviewComment, {
    as: "comments",
    foreignKey: "applicationId",
    onDelete: "CASCADE",
});
ReviewComment.belongsTo(Application, {
    as: "application",
    foreignKey: "applicationId",
});

User.hasMany(ReviewComment, {
    as: "commentsWritten",
    foreignKey: "reviewerId",
    onDelete: "RESTRICT",
});
ReviewComment.belongsTo(User, {
    as: "reviewer",
    foreignKey: "reviewerId",
});

ValidationIssue.hasMany(ReviewComment, {
    as: "comments",
    foreignKey: "issueId",
    onDelete: "CASCADE",
});
ReviewComment.belongsTo(ValidationIssue, {
    as: "issue",
    foreignKey: "issueId",
});
