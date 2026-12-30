-- Más imágenes para productos DV: fotos del mismo modelo desde el fabricante
-- (Philips, Braun, Apple, Movistar) y tiendas chilenas (Paris, SoloTodo, Falabella).
UPDATE products p SET imagen = v.img FROM (VALUES
  ('17693992','https://ssr.col.movistar.es/api/v3/get-pic/content/dam/movistar/estaticos/imagenes/dispositivos/motorola/edge-50-pro-lavanda-01.png'),
  ('17556935','https://media.solotodo.com/media/products/1449551_picture_1630527349.png'),
  ('17815590','https://media.solotodo.com/media/products/1901600_picture_1712557160.jpg'),
  ('17742507','https://media.solotodo.com/media/products/1516010_picture_1640679941.jpg'),
  ('17826504','https://media.solotodo.com/media/products/1580450_picture_1651541087.jpg'),
  ('17784431','https://media.solotodo.com/media/products/1740681_picture_1679587640.png'),
  ('17525404','https://cl-cenco-pim-resizer.ecomm.cencosud.com/unsafe/adaptive-fit-in/792x1068/prd-cl/product-medias/956ca84a-8fab-4055-b7ab-239123d74ddb/MKFQ2DOZPA/MKFQ2DOZPA-1/1729786582962-MKFQ2DOZPA-1-1.jpg'),
  ('17798124','https://media.solotodo.com/media/products/1863926_picture_1705423373.jpg'),
  ('17818853','https://api.solotodo.com/products/230191/picture_file/?width=600&height=600'),
  ('17750086','https://images.philips.com/is/image/philipsconsumer/291757e89d8546b898c6ae790093a4ee?$png$&wid=600&hei=600'),
  ('17750156','https://images.philips.com/is/image/philipsconsumer/f95f6b355baa4e3eade5b40f00e0d50c?$png$&wid=600&hei=600'),
  ('17775290','https://images.ctfassets.net/f2uoy79ix7lt/5wDA4ClbyOXvWq42LEEv9M/62de19ac5e3f792a2ea906b09a6f9ca2/s9_gallery_01_noble-metal_desktop.jpg?w=800'),
  ('17798141','https://cl-dam-resizer.ecomm.cencosud.com/unsafe/adaptive-fit-in/792x1068/cl/paris/259267999/variant/68f8daf470d003c3d8679c4e/images/a08bff8a-7f70-489f-82a8-762388fb8e8f/259267999-0000-001.jpg'),
  ('17701651','https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/MPT63?wid=572&hei=572&fmt=jpeg'),
  ('17721161','https://media.falabella.com/falabellaCL/161871985_01/public'),
  ('17710653','https://ssr.col.movistar.es/api/v3/get-pic/content/dam/movistar/estaticos/imagenes/dispositivos/motorola/edge-50-pro-lavanda-01.png'),
  ('17796141','https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/MPT63?wid=572&hei=572&fmt=jpeg')
) v(sku, img)
WHERE p.sku = v.sku AND p.imagen IS NULL;
