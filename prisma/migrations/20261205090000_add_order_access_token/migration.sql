ALTER TABLE `orders` ADD COLUMN `accessToken` VARCHAR(64) NOT NULL;
CREATE UNIQUE INDEX `orders_accessToken_key` ON `orders`(`accessToken`);
