import express from "express";
import UserRoutes from "../auth/routes/userroutes";
import ApplicantProfileRoutes from "../applicant-profile/routes/applicantprofileroutes";
import ApplicationTypeRoutes from "../application-type/routes/applicationtyperoutes";
import ApplicationRoutes from "../application/routes/applicationroutes";
import DocumentConfigRoutes from "../document-config/routes/documentconfigroutes";
import DocumentRoutes from "../document/routes/documentroutes";
import FieldMappingRoutes from "../field-mapping/routes/fieldmappingroutes";
import ValidationRoutes from "../validation/routes/validationroutes";
import AiRoutes from "../ai/routes/airoutes";
import ReviewRoutes from "../review/routes/reviewroutes";
import NotificationRoutes from "../notification/routes/notificationroutes";
import AuditRoutes from "../audit/routes/auditroutes";
import ReportRoutes from "../report/routes/reportroutes";

const api = express.Router();

api.use("/user", UserRoutes);
api.use("/applicant-profile", ApplicantProfileRoutes);
api.use("/application-types", ApplicationTypeRoutes);
api.use("/applications", ApplicationRoutes);
api.use("/document-config", DocumentConfigRoutes);
api.use("/documents", DocumentRoutes);
api.use("/field-mappings", FieldMappingRoutes);
api.use("/validation", ValidationRoutes);
api.use("/ai", AiRoutes);
api.use("/reviews", ReviewRoutes);
api.use("/notifications", NotificationRoutes);
api.use("/audit", AuditRoutes);
api.use("/reports", ReportRoutes);

export default api;
