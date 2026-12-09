-- Atualização de conteúdo: executar no SQL Editor do projeto incrfwanfvnrebztvffd.
-- Não executar supabase db push: o destino não tem histórico das migrations antigas.
-- Depois, no /admin, clicar em "Publicar no site" para republicar o snapshot.
-- O SQL sozinho não atualiza o arquivo de conteúdo servido pelo Storage.
BEGIN;

UPDATE public.store_settings
SET address = 'Av. Manoel Ribas, 509 - Centro - União da Vitória',
    full_address = 'Av. Manoel Ribas, 509 - Centro - União da Vitória',
    shipping_store_pickup_address = 'Av. Manoel Ribas, 509 - Centro - União da Vitória'
WHERE id = '0e126fae-a17c-4401-a2dd-40c400953619'
  AND store_name = 'Vanessa Lima Shoes'
RETURNING id, address, full_address, shipping_store_pickup_address;

COMMIT;
