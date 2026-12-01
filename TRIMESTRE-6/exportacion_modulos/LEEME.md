# Exportación de módulos

Los hashes de contraseña y tokens se excluyeron por seguridad.

## autor

Registros: 18
Columnas: id_autor, nombre

## categoria

Registros: 17
Columnas: id_categoria, nombre, descripcion

## cliente

Registros: 37
Columnas: id_cliente, nombre, telefono, direccion, id_usuario

## detalle_venta

Registros: 19
Columnas: id_detalle, id_venta, id_libro, cantidad, precio_unitario

## editorial

Registros: 16
Columnas: id_editorial, nombre, pais

## empleado

Registros: 16
Columnas: id_empleado, nombre, apellido, telefono, cargo, id_usuario

## libro

Registros: 19
Columnas: id_libro, titulo, precio, stock, id_categoria, id_editorial

## libro_autor

Registros: 17
Columnas: id_libro, id_autor

## metodo_pago

Registros: 16
Columnas: id_metodo_pago, nombre

## pago

Registros: 17
Columnas: id_pago, id_venta, id_metodo_pago, monto, fecha_pago

## rol

Registros: 6
Columnas: id_rol, nombre, descripcion

## rol_usuario

Registros: 21
Columnas: id_rol, id_usuario

## usuario

Registros: 21
Columnas: id_usuario, username, correo, nombre, telefono, direccion

## venta

Registros: 18
Columnas: id_venta, id_cliente, id_empleado, fecha, total
