import "dotenv/config";
import cors from "cors";
import express from "express";
import UserRoutes from "../auth/routes/userroutes";
import ApplicantProfileRoutes from "../applicant-profile/routes/applicantprofileroutes";
import ApplicationTypeRoutes from "../application-type/routes/applicationtyperoutes";
import ApplicationRoutes from "../application/routes/applicationroutes";
import DocumentConfigRoutes from "../document-config/routes/documentconfigroutes";

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/user", UserRoutes);
app.use("/api/applicant-profile", ApplicantProfileRoutes);
app.use("/api/application-types", ApplicationTypeRoutes);
app.use("/api/applications", ApplicationRoutes);
app.use("/api/document-config", DocumentConfigRoutes);

export default app;
