INSERT OR IGNORE INTO stores(id,name,bio,verified) VALUES ('demo','Vitrina de muestra','Publicaciones ilustrativas sin venta real.',1);
INSERT OR IGNORE INTO listings(id,owner,title,description,category,city,price,kind,detail,images,featured,created) VALUES
('macbook-air','demo','MacBook Air M2 de 13 pulgadas','Equipo de 256 GB con cargador original.','Tecnología','Bogotá, D.C., Bogotá, D.C.',3200000,'Producto','Usado','["/1517336714731-489689fd1ca8.jpg"]',1,8),
('apartamento','demo','Apartamento en El Poblado','Espacio luminoso de dos habitaciones. Valor mensual.','Inmuebles','Medellín, Antioquia',2800000,'Producto','Arriendo','["/1600210492486-724fe5c67fb0.jpg"]',1,7),
('bicicleta','demo','Bicicleta urbana de ruta','Marco ligero y frenos de doble pivote.','Deportes','Santiago De Cali, Valle Del Cauca',950000,'Producto','Usado','["/1485965120184-e220f721d03e.jpg"]',1,6),
('limpieza','demo','Limpieza profesional a domicilio','Aseo general de hogares y oficinas.','Servicios','Barranquilla, Atlántico',85000,'Servicio','Desde','["/1581578731548-c64695cc6952.jpg"]',1,5),
('foto','demo','Fotografía de producto','Sesiones de fotografía para catálogos.','Profesionales','Bogotá, D.C., Bogotá, D.C.',150000,'Servicio','Desde','["/1502920917128-1aa500764cbd.jpg"]',0,4),
('tenis','demo','Tenis deportivos rojos','Talla 39, en caja original.','Moda','Medellín, Antioquia',290000,'Producto','Nuevo','["/1542291026-7eec264c27ff.jpg"]',0,3),
('oficina','demo','Oficinas compartidas','Espacio de trabajo por día.','Empresas','Santiago De Cali, Valle Del Cauca',45000,'Servicio','Presencial','["/1497366754035-f200968a6e72.jpg"]',0,2),
('silla','demo','Silla para sala','Silla individual tapizada.','Hogar','Medellín, Antioquia',399000,'Producto','Nuevo','["/1586023492125-27b2c045efd7.jpg"]',0,1);
UPDATE listings SET city='Santiago De Cali, Valle Del Cauca' WHERE owner='demo' AND city='Cali, Valle Del Cauca';
