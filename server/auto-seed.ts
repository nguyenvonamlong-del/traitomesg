import { db } from "./db";
import {
  usersTable,
  shrimpTypesTable,
  feedTypesTable,
  treatmentTypesTable,
  supplementTypesTable,
  diagnosisTypesTable,
  alertRulesTable,
} from "@shared/schema";

export async function autoSeedDatabase() {
  if (!db) {
    console.log("No database connection, skipping auto-seed");
    return;
  }

  try {
    const existingUsers = await db.select().from(usersTable);
    if (existingUsers.length > 0) {
      console.log("Database already has users, skipping auto-seed");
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
      { key: "starter", nameEn: "Starter Feed", nameVi: "Thức ăn khởi đầu", protein: 40, description: "For early stage shrimp" },
      { key: "grower", nameEn: "Grower Feed", nameVi: "Thức ăn tăng trưởng", protein: 35, description: "For growing shrimp" },
      { key: "finisher", nameEn: "Finisher Feed", nameVi: "Thức ăn hoàn thiện", protein: 32, description: "For harvest-ready shrimp" },
    ]);

    await db.insert(treatmentTypesTable).values([
      { key: "lime", nameEn: "Lime", nameVi: "Vôi", category: "Water Treatment", description: "pH adjustment and disinfection" },
      { key: "microbes", nameEn: "Microbes", nameVi: "Vi sinh", category: "Probiotic", description: "Beneficial microorganisms" },
      { key: "psb", nameEn: "PSB", nameVi: "PSB", category: "Probiotic", description: "Photosynthetic bacteria" },
      { key: "antibiotic_a", nameEn: "Antibiotic A", nameVi: "Kháng sinh A", category: "Antibiotic", description: "General antibiotic treatment" },
      { key: "probiotic_b", nameEn: "Probiotic B", nameVi: "Lợi khuẩn B", category: "Probiotic", description: "Beneficial bacteria supplement" },
      { key: "vitamin_c", nameEn: "Vitamin C Boost", nameVi: "Bổ sung Vitamin C", category: "Vitamin", description: "Immune system support" },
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

    console.log("Auto-seed completed successfully! Created users, catalogs, and alert rules only.");
  } catch (error) {
    console.error("Auto-seed error:", error);
  }
}
