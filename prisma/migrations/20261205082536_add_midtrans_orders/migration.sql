-- CreateTable
CREATE TABLE `orders` (
    `id` VARCHAR(191) NOT NULL,
    `orderNumber` VARCHAR(50) NOT NULL,
    `status` ENUM('PENDING', 'PAID', 'CHALLENGE', 'CANCELLED', 'EXPIRED', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED', 'CHARGEBACK') NOT NULL DEFAULT 'PENDING',
    `currency` VARCHAR(3) NOT NULL DEFAULT 'IDR',
    `productId` VARCHAR(191) NULL,
    `productName` VARCHAR(150) NOT NULL,
    `productSlug` VARCHAR(180) NULL,
    `unitPrice` INTEGER NOT NULL,
    `quantity` INTEGER NOT NULL,
    `subtotal` INTEGER NOT NULL,
    `discountAmount` INTEGER NOT NULL DEFAULT 0,
    `grossAmount` INTEGER NOT NULL,
    `customText` TEXT NULL,
    `customerName` VARCHAR(150) NOT NULL,
    `customerEmail` VARCHAR(191) NOT NULL,
    `customerPhone` VARCHAR(30) NOT NULL,
    `snapToken` VARCHAR(255) NULL,
    `redirectUrl` VARCHAR(500) NULL,
    `midtransTransactionId` VARCHAR(100) NULL,
    `midtransPaymentType` VARCHAR(50) NULL,
    `midtransFraudStatus` VARCHAR(30) NULL,
    `midtransStatus` VARCHAR(50) NULL,
    `paidAt` DATETIME(3) NULL,
    `expiredAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `orders_orderNumber_key`(`orderNumber`),
    INDEX `orders_status_idx`(`status`),
    INDEX `orders_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_events` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NULL,
    `orderNumber` VARCHAR(50) NOT NULL,
    `eventKey` VARCHAR(64) NOT NULL,
    `midtransTransactionId` VARCHAR(100) NULL,
    `transactionStatus` VARCHAR(50) NOT NULL,
    `fraudStatus` VARCHAR(30) NULL,
    `statusCode` VARCHAR(10) NULL,
    `grossAmount` VARCHAR(30) NULL,
    `signatureVerified` BOOLEAN NOT NULL DEFAULT false,
    `rawPayload` JSON NOT NULL,
    `receivedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `processedAt` DATETIME(3) NULL,

    UNIQUE INDEX `payment_events_eventKey_key`(`eventKey`),
    INDEX `payment_events_orderNumber_idx`(`orderNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_events` ADD CONSTRAINT `payment_events_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
