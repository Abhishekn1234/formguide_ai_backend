import "dotenv/config";
import "../features/main/models";
import bcrypt from "bcryptjs";
import { connectDatabase, disconnectDatabase } from "../features/config/db";
import { User } from "../features/auth/models/User";
import { ApplicantProfile } from "../features/applicant-profile/models/ApplicantProfile";
import { ApplicationType } from "../features/application-type/models/ApplicationType";
import { ChecklistItem } from "../features/application-type/models/ChecklistItem";
import { DocumentCategory } from "../features/document-config/models/DocumentCategory";
import { DocumentRequirement } from "../features/document-config/models/DocumentRequirement";
import { DocumentRule } from "../features/document-config/models/DocumentRule";
import { FieldMapping } from "../features/field-mapping/models/FieldMapping";
import { UserRole } from "../features/common/userroles";
import { DocumentRuleType } from "../features/common/documentruletype";
import { IssueSeverity } from "../features/common/issueseverity";
import { FieldDataType } from "../features/common/fielddatatype";

const DEMO_PASSWORD = "Str0ng!Pass123";

const seedUsers = async (): Promise<void> => {
    const accounts = [
        { username: "admin", email: "admin@formguard.test", role: UserRole.ADMIN },
        { username: "reviewer", email: "reviewer@formguard.test", role: UserRole.REVIEWER },
        { username: "applicant", email: "applicant@formguard.test", role: UserRole.APPLICANT },
    ];

    for (const account of accounts) {
        const existing = await User.findOne({ where: { email: account.email } });
        if (existing) {
            console.log(`skip existing user ${account.email}`);
            continue;
        }

        const user = await User.create({
            username: account.username,
            email: account.email,
            password: await bcrypt.hash(DEMO_PASSWORD, 10),
            role: account.role,
        });

        if (account.role === UserRole.APPLICANT) {
            await ApplicantProfile.create({
                userId: user.id,
                firstName: "Asha",
                lastName: "Verma",
                dateOfBirth: "1992-04-18",
                phoneNumber: "+91 90000 11111",
                addressLine1: "14 Nehru Road",
                addressLine2: null,
                city: "Pune",
                state: "Maharashtra",
                postalCode: "411001",
                country: "India",
            });
        }

        console.log(`created ${account.role} account ${account.email}`);
    }
};

const seedApplicationType = async (): Promise<void> => {
    const existing = await ApplicationType.findOne({ where: { slug: "education-scholarship" } });
    if (existing) {
        console.log("skip existing application type education-scholarship");
        return;
    }

    const applicationType = await ApplicationType.create({
        name: "Education Scholarship",
        slug: "education-scholarship",
        description: "Scholarship for undergraduate study.",
        isActive: true,
    });

    await ChecklistItem.bulkCreate([
        {
            applicationTypeId: applicationType.id,
            label: "Applicant details confirmed",
            description: "Name, date of birth and national ID match the supporting documents.",
            isRequired: true,
            sortOrder: 0,
        },
        {
            applicationTypeId: applicationType.id,
            label: "Income proof attached",
            description: "Latest income proof covering the full financial year.",
            isRequired: true,
            sortOrder: 1,
        },
    ]);

    const identity = await DocumentCategory.create({
        name: "Identity",
        slug: "identity",
        description: "Documents that prove who the applicant is.",
        isActive: true,
    });

    const income = await DocumentCategory.create({
        name: "Income",
        slug: "income",
        description: "Documents that prove household income.",
        isActive: true,
    });

    const identityRequirement = await DocumentRequirement.create({
        applicationTypeId: applicationType.id,
        documentCategoryId: identity.id,
        title: "Government photo ID",
        instructions:
            "Upload a passport, national ID or driving licence. Name, date of birth and ID number must be readable.",
        isRequired: true,
        acceptedMimeTypes: ["application/pdf", "image/jpeg", "image/png"],
        maxFileSizeMb: 10,
        sortOrder: 0,
    });

    const incomeRequirement = await DocumentRequirement.create({
        applicationTypeId: applicationType.id,
        documentCategoryId: income.id,
        title: "Income certificate",
        instructions: "Upload the income certificate issued for the current financial year.",
        isRequired: true,
        acceptedMimeTypes: ["application/pdf", "image/jpeg"],
        maxFileSizeMb: 10,
        sortOrder: 1,
    });

    await FieldMapping.bulkCreate([
        {
            documentRequirementId: identityRequirement.id,
            targetKey: "full_name",
            fieldKey: "full_name",
            label: "Full name",
            dataType: FieldDataType.TEXT,
            extractorPattern: null,
            isRequired: true,
            isActive: true,
            sortOrder: 0,
        },
        {
            documentRequirementId: identityRequirement.id,
            targetKey: "date_of_birth",
            fieldKey: "date_of_birth",
            label: "Date of birth",
            dataType: FieldDataType.DATE,
            extractorPattern: null,
            isRequired: true,
            isActive: true,
            sortOrder: 1,
        },
        {
            documentRequirementId: identityRequirement.id,
            targetKey: "national_id",
            fieldKey: "national_id",
            label: "National ID number",
            dataType: FieldDataType.IDENTIFIER,
            extractorPattern: null,
            isRequired: true,
            isActive: true,
            sortOrder: 2,
        },
        {
            documentRequirementId: incomeRequirement.id,
            targetKey: "annual_income",
            fieldKey: "annual_income",
            label: "Annual income",
            dataType: FieldDataType.NUMBER,
            extractorPattern: "annual\\s+income\\s*[:\\-]?\\s*([0-9,]+)",
            isRequired: true,
            isActive: true,
            sortOrder: 0,
        },
    ]);

    await DocumentRule.bulkCreate([
        {
            applicationTypeId: applicationType.id,
            documentRequirementId: null,
            fieldKey: "full_name",
            label: "Applicant name",
            ruleType: DocumentRuleType.REQUIRED,
            pattern: null,
            config: null,
            severity: IssueSeverity.CRITICAL,
            message: "The applicant name could not be found in any document.",
            isActive: true,
            sortOrder: 0,
        },
        {
            applicationTypeId: applicationType.id,
            documentRequirementId: null,
            fieldKey: "date_of_birth",
            label: "Date of birth",
            ruleType: DocumentRuleType.DATE_FORMAT,
            pattern: null,
            config: null,
            severity: IssueSeverity.HIGH,
            message: "Date of birth must be a real calendar date in YYYY-MM-DD format.",
            isActive: true,
            sortOrder: 1,
        },
        {
            applicationTypeId: applicationType.id,
            documentRequirementId: null,
            fieldKey: "national_id",
            label: "National ID number",
            ruleType: DocumentRuleType.IDENTIFIER_FORMAT,
            pattern: "^[A-Z0-9-]{6,20}$",
            config: null,
            severity: IssueSeverity.HIGH,
            message: "National ID numbers are 6 to 20 letters, digits or dashes.",
            isActive: true,
            sortOrder: 2,
        },
        {
            applicationTypeId: null,
            documentRequirementId: incomeRequirement.id,
            fieldKey: "annual_income",
            label: "Annual income",
            ruleType: DocumentRuleType.RANGE,
            pattern: null,
            config: { min: 0, max: 10000000 },
            severity: IssueSeverity.MEDIUM,
            message: "Annual income must be between 0 and 10,000,000.",
            isActive: true,
            sortOrder: 3,
        },
    ]);

    console.log("created application type education-scholarship with rules and field mappings");
};

const main = async (): Promise<void> => {
    await connectDatabase();
    await seedUsers();
    await seedApplicationType();
    await disconnectDatabase();
    console.log(`Seed complete. Demo password for all accounts: ${DEMO_PASSWORD}`);
};

main().catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exit(1);
});
