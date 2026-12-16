-- AlterTable
ALTER TABLE "branches" ADD COLUMN     "alternate_mobile" VARCHAR(20),
ADD COLUMN     "courses_offered" VARCHAR(100)[],
ADD COLUMN     "district" VARCHAR(100),
ADD COLUMN     "google_map_url" TEXT,
ADD COLUMN     "manager_email" VARCHAR(255),
ADD COLUMN     "type" VARCHAR(50),
ADD COLUMN     "website" VARCHAR(255),
ADD COLUMN     "weekly_holidays" VARCHAR(50)[],
ADD COLUMN     "working_hours" VARCHAR(100);
