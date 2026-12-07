-- CreateTable
CREATE TABLE `usuarios` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(150) NOT NULL,
    `senha` VARCHAR(255) NOT NULL,
    `cargo` ENUM('admin', 'user') NOT NULL DEFAULT 'user',

    UNIQUE INDEX `usuarios_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `eventos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(150) NOT NULL,
    `descricao` TEXT NOT NULL,
    `data` DATE NOT NULL,
    `local` VARCHAR(200) NOT NULL,
    `maximo_voluntarios` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `voluntarios` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(150) NOT NULL,
    `email` VARCHAR(150) NOT NULL,
    `celular` VARCHAR(20) NULL,

    UNIQUE INDEX `voluntarios_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `eventos_voluntarios` (
    `evento_id` INTEGER NOT NULL,
    `voluntario_id` INTEGER NOT NULL,

    INDEX `eventos_voluntarios_voluntario_id_idx`(`voluntario_id`),
    PRIMARY KEY (`evento_id`, `voluntario_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `eventos_voluntarios` ADD CONSTRAINT `eventos_voluntarios_evento_id_fkey` FOREIGN KEY (`evento_id`) REFERENCES `eventos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `eventos_voluntarios` ADD CONSTRAINT `eventos_voluntarios_voluntario_id_fkey` FOREIGN KEY (`voluntario_id`) REFERENCES `voluntarios`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
