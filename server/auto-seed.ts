import { db } from "./db";
import {
  usersTable,
  shrimpTypesTable,
  feedTypesTable,
  treatmentTypesTable,
  supplementTypesTable,
  diagnosisTypesTable,
  alertRulesTable,
  shrimpStatusesTable,
  pcrDiseasesTable,
  feedAdditivesTable,
} from "@shared/schema";

export async function autoSeedDatabase() {
  if (!db) {
    console.log("No database connection, skipping auto-seed");
    return;
  }

  try {
    const existingUsers = await db.select().from(usersTable);
    if (existingUsers.length > 0) {
      console.log("Database already has users, checking new catalog tables...");
      await seedNewCatalogs();
      return;
    }

    console.log("Auto-seeding database on first run...");

    await db.insert(usersTable).values([
      {
        id: "1",
        username: "admin",
        password: "admin123",
        role: "ADMIN",
        displayName: "Admin User",
        mfaEnabled: false,
      },
      {
        id: "2",
        username: "manager",
        password: "manager123",
        role: "MANAGER",
        displayName: "Farm Manager",
        mfaEnabled: false,
      },
      {
        id: "3",
        username: "employee",
        password: "employee123",
        role: "EMPLOYEE",
        displayName: "Farm Employee",
        assignedPonds: [],
        mfaEnabled: false,
      },
    ]);

    await db.insert(shrimpTypesTable).values([
      { key: "vannamei", nameEn: "Vannamei", nameVi: "Tôm thẻ chân trắng", description: "Pacific white shrimp" },
      { key: "black_tiger", nameEn: "Black Tiger", nameVi: "Tôm sú", description: "Giant tiger prawn" },
      { key: "monodon", nameEn: "Monodon", nameVi: "Tôm Monodon", description: "Monodon shrimp variety" },
    ]);

    await db.insert(feedTypesTable).values([
      { key: "NO_0", nameEn: "No.0", nameVi: "No.0", protein: 40, description: "Starter feed for PL stage" },
      { key: "NO_1", nameEn: "No.1", nameVi: "No.1", protein: 38, description: "Early growth feed" },
      { key: "NO_2", nameEn: "No.2", nameVi: "No.2", protein: 35, description: "Grower feed" },
      { key: "starter", nameEn: "Starter Feed", nameVi: "Thức ăn khởi đầu", protein: 40, description: "For early stage shrimp" },
      { key: "grower", nameEn: "Grower Feed", nameVi: "Thức ăn tăng trưởng", protein: 35, description: "For growing shrimp" },
      { key: "finisher", nameEn: "Finisher Feed", nameVi: "Thức ăn hoàn thiện", protein: 32, description: "For harvest-ready shrimp" },
    ]);

    await db.insert(treatmentTypesTable).values([
      { key: "TIPTOPP_POND", nameEn: "Tiptopp Pond", nameVi: "Tiptopp Pond", category: "Water Treatment", description: "Water treatment product" },
      { key: "PSB", nameEn: "PSB", nameVi: "PSB", category: "Probiotic", description: "Photosynthetic bacteria" },
      { key: "VOI", nameEn: "Lime", nameVi: "Vôi", category: "Water Treatment", description: "pH adjustment and disinfection" },
      { key: "KALI", nameEn: "Potassium", nameVi: "Kali", category: "Mineral", description: "Potassium supplement" },
      { key: "MG", nameEn: "Magnesium", nameVi: "MG", category: "Mineral", description: "Magnesium supplement" },
      { key: "CANXI", nameEn: "Calcium", nameVi: "Canxi", category: "Mineral", description: "Calcium supplement" },
      { key: "VI_SINH", nameEn: "Microbes", nameVi: "Vi sinh", category: "Probiotic", description: "Beneficial microorganisms" },
      { key: "lime", nameEn: "Lime", nameVi: "Vôi", category: "Water Treatment", description: "pH adjustment and disinfection" },
      { key: "microbes", nameEn: "Microbes", nameVi: "Vi sinh", category: "Probiotic", description: "Beneficial microorganisms" },
      { key: "psb", nameEn: "PSB", nameVi: "PSB", category: "Probiotic", description: "Photosynthetic bacteria" },
    ]);

    await db.insert(supplementTypesTable).values([
      { key: "mineral", nameEn: "Mineral", nameVi: "Khoáng", category: "Mineral", description: "Essential minerals supplement" },
      { key: "fermented_garlic", nameEn: "Fermented Garlic", nameVi: "Tỏi lên men", category: "Immune Booster", description: "Natural immune booster" },
      { key: "balangut", nameEn: "Balangut", nameVi: "Balangut", category: "Feed Additive", description: "Feed enhancement additive" },
      { key: "mineral_mix", nameEn: "Mineral Mix", nameVi: "Hỗn hợp khoáng", category: "Mineral", description: "Essential minerals" },
      { key: "calcium", nameEn: "Calcium Supplement", nameVi: "Bổ sung canxi", category: "Mineral", description: "For shell development" },
      { key: "oxygen_booster", nameEn: "Oxygen Booster", nameVi: "Tăng oxy", category: "Water Quality", description: "Increases dissolved oxygen" },
    ]);

    await db.insert(diagnosisTypesTable).values([
      { key: "vibrio", nameEn: "Vibrio Infection", nameVi: "Nhiễm Vibrio", symptoms: "Lethargy, reduced feeding", description: "Bacterial infection" },
      { key: "white_spot", nameEn: "White Spot Disease", nameVi: "Bệnh đốm trắng", symptoms: "White spots on shell", description: "Viral infection" },
      { key: "ems", nameEn: "Early Mortality Syndrome", nameVi: "Hội chứng chết sớm", symptoms: "High mortality in early stage", description: "Acute hepatopancreatic necrosis" },
    ]);

    await db.insert(alertRulesTable).values([
      { id: "rule-1", field: "temperature", ruleType: "RANGE", minValue: 26, maxValue: 32, severity: "WARNING", isActive: true, actionPolicy: "Alert manager" },
      { id: "rule-2", field: "dissolvedOxygen", ruleType: "MIN", minValue: 4, severity: "CRITICAL", isActive: true, actionPolicy: "Alert all staff" },
      { id: "rule-3", field: "pH", ruleType: "RANGE", minValue: 7.0, maxValue: 8.5, severity: "WARNING", isActive: true, actionPolicy: "Alert manager" },
      { id: "rule-4", field: "mortality", ruleType: "MAX", maxValue: 1.0, severity: "CRITICAL", isActive: true, actionPolicy: "Immediate inspection" },
    ]);

    await seedNewCatalogs();

    console.log("Auto-seed completed successfully!");
  } catch (error) {
    console.error("Auto-seed error:", error);
  }
}

async function seedNewCatalogs() {
  try {
    const existingStatuses = await db.select().from(shrimpStatusesTable);
    if (existingStatuses.length === 0) {
      console.log("Seeding shrimp_statuses catalog...");
      await db.insert(shrimpStatusesTable).values([
        { code: "GOOD", displayNameEn: "Good", displayNameVi: "Tốt", active: true },
        { code: "WARNING", displayNameEn: "Warning", displayNameVi: "Cảnh báo", active: true },
        { code: "BAD", displayNameEn: "Bad", displayNameVi: "Xấu", active: true },
        { code: "STRESSED", displayNameEn: "Stressed", displayNameVi: "Căng thẳng", active: true },
        { code: "SICK", displayNameEn: "Sick", displayNameVi: "Bệnh", active: true },
        { code: "UNKNOWN", displayNameEn: "Unknown", displayNameVi: "Không xác định", active: true },
      ]);
    }

    const existingPcrDiseases = await db.select().from(pcrDiseasesTable);
    if (existingPcrDiseases.length === 0) {
      console.log("Seeding pcr_diseases catalog...");
      await db.insert(pcrDiseasesTable).values([
        { diseaseCode: "EHP", displayNameEn: "EHP", displayNameVi: "EHP", active: true },
        { diseaseCode: "WSSV", displayNameEn: "White Spot Syndrome", displayNameVi: "Đốm trắng (WSSV)", active: true },
        { diseaseCode: "AHPND", displayNameEn: "Acute Hepatopancreatic Necrosis", displayNameVi: "Hoại tử gan tụy cấp (AHPND)", active: true },
        { diseaseCode: "IMNV", displayNameEn: "Infectious Myonecrosis", displayNameVi: "Hoại tử cơ (IMNV)", active: true },
        { diseaseCode: "HPV", displayNameEn: "Hepatopancreatic Parvovirus", displayNameVi: "Parvovirus gan tụy (HPV)", active: true },
      ]);
    }

    const existingAdditives = await db.select().from(feedAdditivesTable);
    if (existingAdditives.length === 0) {
      console.log("Seeding feed_additives catalog...");
      await db.insert(feedAdditivesTable).values([
        { key: "VITAMIN", nameEn: "Vitamin", nameVi: "Vitamin", category: "Supplement", description: "Vitamin supplement for feed" },
        { key: "KHOANG", nameEn: "Mineral", nameVi: "Khoáng", category: "Mineral", description: "Mineral supplement for feed" },
        { key: "BALANGUT", nameEn: "Balangut", nameVi: "Balangut", category: "Feed Additive", description: "Feed enhancement additive" },
        { key: "PSB", nameEn: "PSB", nameVi: "PSB", category: "Probiotic", description: "Photosynthetic bacteria additive" },
      ]);
    }

    const farmFeedTypes = [
      { key: "Flakes", nameEn: "Flakes", nameVi: "Flakes", protein: 42, description: "Starter flake feed for PL stage" },
      { key: "No.0", nameEn: "No.0", nameVi: "No.0", protein: 40, description: "Starter feed size 0" },
      { key: "No.1", nameEn: "No.1", nameVi: "No.1", protein: 38, description: "Early growth feed size 1" },
      { key: "No.2", nameEn: "No.2", nameVi: "No.2", protein: 36, description: "Grower feed size 2" },
      { key: "No.3", nameEn: "No.3", nameVi: "No.3", protein: 34, description: "Grower feed size 3" },
      { key: "No.4", nameEn: "No.4", nameVi: "No.4", protein: 32, description: "Finisher feed size 4" },
      { key: "No.5", nameEn: "No.5", nameVi: "No.5", protein: 30, description: "Finisher feed size 5" },
    ];
    const existingFeeds = await db.select().from(feedTypesTable);
    const existingFeedKeys = new Set(existingFeeds.map(f => f.key));
    const missingFeeds = farmFeedTypes.filter(f => !existingFeedKeys.has(f.key));
    if (missingFeeds.length > 0) {
      console.log(`Seeding ${missingFeeds.length} missing feed types...`);
      await db.insert(feedTypesTable).values(missingFeeds);
    }

    const farmTreatments = [
      { key: "TIPTOPP_POND", nameEn: "Tiptopp Pond", nameVi: "Tiptopp Pond", category: "Water Treatment", description: "Water treatment product" },
      { key: "PSB", nameEn: "PSB", nameVi: "PSB", category: "Probiotic", description: "Photosynthetic bacteria" },
      { key: "VOI", nameEn: "Lime", nameVi: "Vôi", category: "Water Treatment", description: "pH adjustment and disinfection" },
      { key: "KALI", nameEn: "Potassium", nameVi: "Kali", category: "Mineral", description: "Potassium supplement" },
      { key: "MG", nameEn: "Magnesium", nameVi: "MG", category: "Mineral", description: "Magnesium supplement" },
      { key: "CANXI", nameEn: "Calcium", nameVi: "Canxi", category: "Mineral", description: "Calcium supplement" },
      { key: "VI_SINH", nameEn: "Microbes", nameVi: "Vi sinh", category: "Probiotic", description: "Beneficial microorganisms" },
    ];
    const existingTreatments = await db.select().from(treatmentTypesTable);
    const existingTreatmentKeys = new Set(existingTreatments.map(t => t.key));
    const missingTreatments = farmTreatments.filter(t => !existingTreatmentKeys.has(t.key));
    if (missingTreatments.length > 0) {
      console.log(`Seeding ${missingTreatments.length} missing treatment types...`);
      await db.insert(treatmentTypesTable).values(missingTreatments);
    }

    const farmSupplements = [
      { key: "PSB", nameEn: "PSB", nameVi: "PSB", category: "Probiotic", description: "Photosynthetic bacteria supplement" },
    ];
    const existingSupplements = await db.select().from(supplementTypesTable);
    const existingSupplementKeys = new Set(existingSupplements.map(s => s.key));
    const missingSupplements = farmSupplements.filter(s => !existingSupplementKeys.has(s.key));
    if (missingSupplements.length > 0) {
      console.log(`Seeding ${missingSupplements.length} missing supplement types...`);
      await db.insert(supplementTypesTable).values(missingSupplements);
    }
  } catch (error) {
    console.error("Error seeding new catalogs:", error);
  }
}
