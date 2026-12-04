-- CreateTable
CREATE TABLE `site_settings` (
    `id` VARCHAR(20) NOT NULL DEFAULT 'default',
    `whatsappNumber` VARCHAR(20) NOT NULL,
    `instagramUsername` VARCHAR(100) NOT NULL,
    `instagramUrl` VARCHAR(255) NOT NULL,
    `email` VARCHAR(191) NULL,
    `address` TEXT NOT NULL,
    `openingHours` TEXT NOT NULL,
    `mapLatitude` DECIMAL(10, 7) NOT NULL,
    `mapLongitude` DECIMAL(10, 7) NOT NULL,
    `mapUrl` VARCHAR(500) NOT NULL,
    `aboutTitle` VARCHAR(200) NOT NULL,
    `aboutDescription` TEXT NOT NULL,
    `aboutImageUrl` VARCHAR(255) NULL,
    `aboutSince` VARCHAR(50) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `homepage_featured_products` (
    `id` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `homepage_featured_products_isActive_sortOrder_idx`(`isActive`, `sortOrder`),
    UNIQUE INDEX `homepage_featured_products_productId_key`(`productId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `homepage_documents` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(150) NOT NULL,
    `tag` VARCHAR(100) NOT NULL,
    `quote` TEXT NOT NULL,
    `imageUrl` VARCHAR(255) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `homepage_documents_isActive_sortOrder_idx`(`isActive`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `homepage_featured_products` ADD CONSTRAINT `homepage_featured_products_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
