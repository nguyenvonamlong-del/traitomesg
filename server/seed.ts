import { db } from "./db";
import {
  usersTable,
  pondsTable,
  sensorReadingsTable,
  dailyReportsTable,
  alertsTable,
  alertRulesTable,
  diagnosesTable,
  shrimpTypesTable,
  feedTypesTable,
  treatmentTypesTable,
  supplementTypesTable,
  diagnosisTypesTable,
} from "@shared/schema";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("Starting database seed...");

  // Check if data already exists
  const existingUsers = await db.select().from(usersTable);
  if (existingUsers.length > 0) {
    console.log("Database already seeded. Skipping...");
    return;
  }

  // Seed users
  console.log("Seeding users...");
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
      assignedPonds: ["B1", "B2", "C3"],
      mfaEnabled: false,
    },
  ]);

  // Seed shrimp types catalog
  console.log("Seeding shrimp types...");
  await db.insert(shrimpTypesTable).values([
    { key: "vannamei", nameEn: "Vannamei", nameVi: "Tôm thẻ chân trắng", description: "Pacific white shrimp" },
    { key: "black_tiger", nameEn: "Black Tiger", nameVi: "Tôm sú", description: "Giant tiger prawn" },
    { key: "monodon", nameEn: "Monodon", nameVi: "Tôm Monodon", description: "Monodon shrimp variety" },
  ]);

  // Seed feed types catalog
  console.log("Seeding feed types...");
  await db.insert(feedTypesTable).values([
    { key: "starter", nameEn: "Starter Feed", nameVi: "Thức ăn khởi đầu", protein: 40, description: "For early stage shrimp" },
    { key: "grower", nameEn: "Grower Feed", nameVi: "Thức ăn tăng trưởng", protein: 35, description: "For growing shrimp" },
    { key: "finisher", nameEn: "Finisher Feed", nameVi: "Thức ăn hoàn thiện", protein: 32, description: "For harvest-ready shrimp" },
  ]);

  // Seed treatment types catalog
  console.log("Seeding treatment types...");
  await db.insert(treatmentTypesTable).values([
    { key: "lime", nameEn: "Lime", nameVi: "Vôi", category: "Water Treatment", description: "pH adjustment and disinfection" },
    { key: "microbes", nameEn: "Microbes", nameVi: "Vi sinh", category: "Probiotic", description: "Beneficial microorganisms" },
    { key: "psb", nameEn: "PSB", nameVi: "PSB", category: "Probiotic", description: "Photosynthetic bacteria" },
    { key: "antibiotic_a", nameEn: "Antibiotic A", nameVi: "Kháng sinh A", category: "Antibiotic", description: "General antibiotic treatment" },
    { key: "probiotic_b", nameEn: "Probiotic B", nameVi: "Lợi khuẩn B", category: "Probiotic", description: "Beneficial bacteria supplement" },
    { key: "vitamin_c", nameEn: "Vitamin C Boost", nameVi: "Bổ sung Vitamin C", category: "Vitamin", description: "Immune system support" },
  ]);

  // Seed supplement types catalog
  console.log("Seeding supplement types...");
  await db.insert(supplementTypesTable).values([
    { key: "mineral", nameEn: "Mineral", nameVi: "Khoáng", category: "Mineral", description: "Essential minerals supplement" },
    { key: "fermented_garlic", nameEn: "Fermented Garlic", nameVi: "Tỏi lên men", category: "Immune Booster", description: "Natural immune booster" },
    { key: "balangut", nameEn: "Balangut", nameVi: "Balangut", category: "Feed Additive", description: "Feed enhancement additive" },
    { key: "mineral_mix", nameEn: "Mineral Mix", nameVi: "Hỗn hợp khoáng", category: "Mineral", description: "Essential minerals" },
    { key: "calcium", nameEn: "Calcium Supplement", nameVi: "Bổ sung canxi", category: "Mineral", description: "For shell development" },
    { key: "oxygen_booster", nameEn: "Oxygen Booster", nameVi: "Tăng oxy", category: "Water Quality", description: "Increases dissolved oxygen" },
  ]);

  // Seed diagnosis types catalog
  console.log("Seeding diagnosis types...");
  await db.insert(diagnosisTypesTable).values([
    { key: "vibrio", nameEn: "Vibrio Infection", nameVi: "Nhiễm Vibrio", symptoms: "Lethargy, reduced feeding", description: "Bacterial infection" },
    { key: "white_spot", nameEn: "White Spot Disease", nameVi: "Bệnh đốm trắng", symptoms: "White spots on shell", description: "Viral infection" },
    { key: "ems", nameEn: "Early Mortality Syndrome", nameVi: "Hội chứng chết sớm", symptoms: "High mortality in early stage", description: "Acute hepatopancreatic necrosis" },
  ]);

  // Seed ponds (36 ponds across 3 zones)
  console.log("Seeding ponds...");
  const zones = ["A", "B", "C"];
  const shrimpTypes = ["vannamei", "black_tiger", "monodon"];
  const shrimpTypeNames: Record<string, string> = {
    vannamei: "Vannamei",
    black_tiger: "Black Tiger",
    monodon: "Monodon",
  };
  const statuses = ["GOOD", "WARNING", "BAD"];
  const assignedUsers = ["admin", "manager", "employee"];

  const ponds = [];
  for (const zone of zones) {
    for (let i = 1; i <= 12; i++) {
      const shrimpTypeKey = shrimpTypes[Math.floor(Math.random() * shrimpTypes.length)];
      const rand = Math.random();
      let status = "GOOD";
      if (rand > 0.9) status = "BAD";
      else if (rand > 0.7) status = "WARNING";
      
      ponds.push({
        pondId: `${zone}${i}`,
        groupZone: zone,
        currentShrimpTypeKey: shrimpTypeKey,
        shrimpType: shrimpTypeNames[shrimpTypeKey],
        status,
        sizeM2: 500 + Math.floor(Math.random() * 500),
        depthM: 1.2 + Math.random() * 0.6,
        isActive: true,
        assignedTo: assignedUsers[Math.floor(Math.random() * assignedUsers.length)],
      });
    }
  }
  await db.insert(pondsTable).values(ponds);

  // Seed sensor readings
  console.log("Seeding sensor readings...");
  const sensorReadings = ponds.map((pond) => ({
    id: `sensor-${pond.pondId}`,
    pondId: pond.pondId,
    temperature: 27 + Math.random() * 3,
    dissolvedOxygen: 5 + Math.random() * 3,
    pH: 7.5 + Math.random() * 1,
    timestamp: new Date(),
  }));
  await db.insert(sensorReadingsTable).values(sensorReadings);

  // Seed daily reports
  console.log("Seeding daily reports...");
  const dailyReports = [];
  const reportPonds = ["A1", "A2", "A3", "B1", "B2"];
  for (const pondId of reportPonds) {
    for (let doc = 30; doc <= 60; doc++) {
      const date = new Date();
      date.setDate(date.getDate() - (60 - doc));
      
      dailyReports.push({
        id: `report-${pondId}-${doc}`,
        pondId,
        date: date.toISOString().split("T")[0],
        doc,
        sizeG: 5 + doc * 0.3 + Math.random() * 2,
        adgGPerDay: 0.25 + Math.random() * 0.1,
        foodAmount: 50 + doc * 2 + Math.random() * 20,
        numberOfFeed: 4 + Math.floor(Math.random() * 2),
        healthStatus: "GOOD",
        mortalityKg: Math.random() > 0.7 ? Math.random() * 0.8 : 0,
        dissolvedOxygen: 5 + Math.random() * 3,
        temperature: 27 + Math.random() * 3,
        pH: 7.5 + Math.random() * 1,
        treatments: [],
        supplements: [],
        diagnoses: [],
        submittedBy: "system",
        submittedAt: date,
      });
    }
  }
  await db.insert(dailyReportsTable).values(dailyReports);

  // Seed alert rules
  console.log("Seeding alert rules...");
  await db.insert(alertRulesTable).values([
    { id: "rule-1", field: "temperature", ruleType: "RANGE", minValue: 26, maxValue: 32, severity: "WARNING", isActive: true, actionPolicy: "Alert manager" },
    { id: "rule-2", field: "dissolvedOxygen", ruleType: "MIN", minValue: 4, severity: "CRITICAL", isActive: true, actionPolicy: "Alert all staff" },
    { id: "rule-3", field: "pH", ruleType: "RANGE", minValue: 7.0, maxValue: 8.5, severity: "WARNING", isActive: true, actionPolicy: "Alert manager" },
    { id: "rule-4", field: "mortality", ruleType: "MAX", maxValue: 1.0, severity: "CRITICAL", isActive: true, actionPolicy: "Immediate inspection" },
  ]);

  // Seed alerts based on pond status
  console.log("Seeding alerts...");
  const badPonds = ponds.filter((p) => p.status === "BAD");
  const warningPonds = ponds.filter((p) => p.status === "WARNING");
  
  const alerts: Array<{
    id: string;
    type: string;
    severity: string;
    pondId: string;
    message: string;
    status: string;
    assignedTo?: string;
    createdAt: Date;
  }> = [];
  badPonds.forEach((pond, index) => {
    alerts.push({
      id: `alert-${index}`,
      type: "Water Quality",
      severity: "CRITICAL",
      pondId: pond.pondId,
      message: `Critical water quality issue detected in ${pond.pondId}`,
      status: "OPEN",
      createdAt: new Date(),
    });
  });
  
  warningPonds.slice(0, 3).forEach((pond, index) => {
    alerts.push({
      id: `alert-warning-${index}`,
      type: "Temperature",
      severity: "WARNING",
      pondId: pond.pondId,
      message: `Temperature fluctuation in ${pond.pondId}`,
      status: "INVESTIGATING",
      assignedTo: "manager",
      createdAt: new Date(Date.now() - 3600000),
    });
  });
  
  if (alerts.length > 0) {
    await db.insert(alertsTable).values(alerts);
  }

  // Seed diagnoses
  console.log("Seeding diagnoses...");
  await db.insert(diagnosesTable).values([
    {
      id: "diag-1",
      pondId: "A1",
      doc: 45,
      typeKey: "vibrio",
      typeName: "Vibrio Infection",
      severity: "HIGH",
      description: "Signs of Vibrio infection detected",
      descriptionVi: "Phát hiện dấu hiệu nhiễm Vibrio",
      diagnosedAt: new Date(Date.now() - 86400000 * 5),
    },
    {
      id: "diag-2",
      pondId: "A2",
      doc: 50,
      typeKey: "white_spot",
      typeName: "White Spot Disease",
      severity: "MEDIUM",
      description: "Early signs of white spot disease",
      descriptionVi: "Dấu hiệu sớm của bệnh đốm trắng",
      diagnosedAt: new Date(Date.now() - 86400000 * 3),
    },
    {
      id: "diag-3",
      pondId: "B1",
      doc: 38,
      typeKey: "ems",
      typeName: "Early Mortality Syndrome",
      severity: "LOW",
      description: "Monitoring for potential EMS",
      descriptionVi: "Theo dõi nguy cơ EMS",
      diagnosedAt: new Date(Date.now() - 86400000 * 7),
    },
  ]);

  console.log("Database seeding completed successfully!");
}

seed().catch((error) => {
  console.error("Error seeding database:", error);
  process.exit(1);
});
