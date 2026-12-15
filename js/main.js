class Vino {
    constructor(id, nombre, precio, cepa, stock) {
        this.id = id
        this.nombre = nombre
        this.precio = precio
        this.cepa = cepa
        this.stock = stock
    }

    calcularPrecioConIva() {
        return this.precio * 1.21
    }

    descontarStock(cantidad) {
        let hayStockSuficiente = false
        if (this.stock >= cantidad) {
            this.stock = this.stock - cantidad
            hayStockSuficiente = true
        }
        return hayStockSuficiente
    }

    reponerStock(cantidad) {
        this.stock = this.stock + cantidad
    }
}

const urlProductos = "./data/productos.json"
const claveCatalogo = "catalogoVinoteca"
const claveCarrito = "carritoVinoteca"
const demoraCarga = 1200
const demoraAviso = 3500
const tiempoReserva = 300

const cuponesDisponibles = {
    CAVA15: {
        codigo: "CAVA15",
        porcentaje: 15
    }
}

let listaVino = []
let carrito = []
let cuponActivo = null
let temporizadorAvisoId = null
let segundosRestantesCarrito = tiempoReserva
let intervaloCarritoId = null

const esperarDemora = (milisegundos) =>
    new Promise((resolve) => {
        setTimeout(resolve, milisegundos)
    })

const guardarCatalogo = () => {
    localStorage.setItem(claveCatalogo, JSON.stringify(listaVino))
}

const reconstruirVinoGuardado = (vinoGuardado) => {
    if (!vinoGuardado) {
        throw new Error("Datos invalidos en un vino del catalogo.")
    }

    const { id, nombre, precio, cepa, stock } = vinoGuardado
    const idNumerico = parseInt(id)
    const precioNumerico = parseFloat(precio)
    const stockNumerico = parseInt(stock)
    const datosCorrectos =
        !isNaN(idNumerico) &&
        nombre &&
        nombre.trim() !== "" &&
        cepa &&
        cepa.trim() !== "" &&
        !isNaN(precioNumerico) &&
        precioNumerico > 0 &&
        !isNaN(stockNumerico) &&
        stockNumerico >= 0

    if (!datosCorrectos) {
        throw new Error("Se detectaron productos con datos incompletos o invalidos.")
    }

    return new Vino(idNumerico, nombre.trim(), precioNumerico, cepa.trim(), stockNumerico)
}

const construirCatalogoDesdeDatos = (datosCrudos, mensajeFormatoInvalido) => {
    if (!Array.isArray(datosCrudos)) {
        throw new Error(mensajeFormatoInvalido)
    }

    const catalogoReconstruido = []
    datosCrudos.forEach((vinoCrudo) => {
        catalogoReconstruido.push(reconstruirVinoGuardado(vinoCrudo))
    })

    return catalogoReconstruido
}

const agregarVinoFaltante = (vinoJson, destino) => {
    const existeEnDestino = destino.some((vinoLocal) => vinoLocal.id === vinoJson.id)
    if (!existeEnDestino) {
        destino.push(vinoJson)
    }
}

const sincronizarCatalogoConStorage = (catalogoDesdeJson) => {
    const textoGuardado = localStorage.getItem(claveCatalogo)

    if (textoGuardado === null) {
        return catalogoDesdeJson
    }

    let datosGuardados
    try {
        datosGuardados = JSON.parse(textoGuardado)
    } catch (error) {
        throw new Error("No se pudo cargar el catalogo de vinos porque los datos guardados estan dañados.")
    }

    const catalogoGuardado = construirCatalogoDesdeDatos(
        datosGuardados,
        "El formato del catalogo guardado en el navegador no es valido."
    )

    if (catalogoGuardado.length === 0) {
        return catalogoDesdeJson
    }

    catalogoDesdeJson.forEach((vinoJson) => {
        agregarVinoFaltante(vinoJson, catalogoGuardado)
    })

    return catalogoGuardado
}

const obtenerMensajeErrorCarga = (error) => {
    if (error instanceof TypeError) {
        return "No se pudo conectar con data/productos.json. Verifica tu conexion o abre el proyecto con un servidor local (por ejemplo, Live Server)."
    }

    if (error instanceof SyntaxError) {
        return "El archivo data/productos.json tiene un formato JSON invalido y no pudo procesarse."
    }

    return error.message || "Ocurrio un error inesperado al cargar los productos."
}

const guardarCarrito = () => {
    if (carrito.length === 0) {
        localStorage.removeItem(claveCarrito)
    } else {
        localStorage.setItem(claveCarrito, JSON.stringify(carrito))
    }
}

const agregarItemRecuperado = (itemGuardado, destino) => {
    const { vino, cantidad } = itemGuardado
    const vinoEnCatalogo = vino ? listaVino.find((vinoLista) => vinoLista.id === vino.id) : null

    if (vinoEnCatalogo && cantidad > 0) {
        destino.push({ vino: vinoEnCatalogo, cantidad: cantidad })
    }
}

const recuperarCarrito = () => {
    const carritoReconstruido = []
    const textoCarrito = localStorage.getItem(claveCarrito)

    if (textoCarrito !== null) {
        try {
            const carritoGuardado = JSON.parse(textoCarrito)
            carritoGuardado.forEach((itemGuardado) => {
                agregarItemRecuperado(itemGuardado, carritoReconstruido)
            })
        } catch (error) {
            throw new Error("No se pudo recuperar el carrito anterior debido a datos locales dañados.")
        }
    }

    return carritoReconstruido
}

const vistaTienda = document.getElementById("vista-tienda")
const btnVistaTienda = document.getElementById("btn-vista-tienda")
const estadoCarga = document.getElementById("estado-carga")
const contenedorItems = document.getElementById("contenedor-items")
const contenedorCarrito = document.getElementById("contenedor-carrito")
const contenedorTemporizadorCarrito = document.getElementById("contenedor-temporizador-carrito")
const textoTemporizadorCarrito = document.getElementById("texto-temporizador-carrito")
const contenedorComprobante = document.getElementById("contenedor-comprobante")
const inputBusqueda = document.getElementById("input-busqueda")
const selectFiltroCepa = document.getElementById("select-filtro-cepa")
const btnLimpiarFiltros = document.getElementById("btn-limpiar-filtros")
const textoSubtotal = document.getElementById("texto-subtotal")
const textoIva = document.getElementById("texto-iva")
const textoTotalIva = document.getElementById("texto-total-iva")
const filaDescuentoCupon = document.getElementById("fila-descuento-cupon")
const etiquetaDescuentoCupon = document.getElementById("etiqueta-descuento-cupon")
const textoDescuentoCupon = document.getElementById("texto-descuento-cupon")
const textoTotalFinal = document.getElementById("texto-total-final")
const inputCliente = document.getElementById("input-cliente")
const selectPago = document.getElementById("select-pago")
const inputCupon = document.getElementById("input-cupon")
const btnAplicarCupon = document.getElementById("btn-aplicar-cupon")
const mensajeCupon = document.getElementById("mensaje-cupon")
const btnFinalizarVenta = document.getElementById("btn-finalizar-venta")
const btnVaciarCarrito = document.getElementById("btn-vaciar-carrito")
const bannerAviso = document.getElementById("banner-aviso")
const textoBannerAviso = document.getElementById("texto-banner-aviso")
const btnUsarCuponBanner = document.getElementById("btn-usar-cupon-banner")
const btnCerrarBanner = document.getElementById("btn-cerrar-banner")

const mostrarVistaTienda = () => {
    if (typeof vistaAdmin !== "undefined" && vistaAdmin) {
        vistaAdmin.classList.add("oculto")
    }
    vistaTienda.classList.remove("oculto")
    btnVistaTienda.classList.add("btn-nav-activo")
    if (typeof btnVistaAdmin !== "undefined" && btnVistaAdmin) {
        btnVistaAdmin.classList.remove("btn-nav-activo")
    }
}

const aplicarDescuento = (monto, porcentaje) => monto * (1 - porcentaje / 100)

const mostrarToastCarrito = (texto) => {
    Toastify({
        text: texto,
        duration: 3000,
        destination: "https://github.com/apvarun/toastify-js",
        newWindow: true,
        close: true,
        gravity: "top",
        position: "right",
        stopOnFocus: true,
        style: {
            background: "linear-gradient(to right, #00b09b, #96c93d)"
        },
        onClick: function () {}
    }).showToast()
}

const establecerControlesHabilitados = (habilitado) => {
    const controles = [
        inputBusqueda,
        selectFiltroCepa,
        btnLimpiarFiltros,
        btnFinalizarVenta,
        btnVaciarCarrito,
        btnAplicarCupon,
        inputCupon,
        btnUsarCuponBanner
    ]

    controles.forEach((control) => {
        control.disabled = !habilitado
    })

    if (typeof establecerControlesAdminHabilitados === "function") {
        establecerControlesAdminHabilitados(habilitado)
    }
}

const mostrarEstadoCargaCatalogo = () => {
    contenedorItems.innerHTML = ""
    estadoCarga.classList.remove("oculto")

    if (typeof mostrarEstadoCargaAdmin === "function") {
        mostrarEstadoCargaAdmin()
    }
}

const ocultarEstadoCargaCatalogo = () => {
    estadoCarga.classList.add("oculto")

    if (typeof ocultarEstadoCargaAdmin === "function") {
        ocultarEstadoCargaAdmin()
    }
}

const restablecerDatosIniciales = () => {
    localStorage.removeItem(claveCatalogo)
    localStorage.removeItem(claveCarrito)
    iniciarSimulador()
}

const mostrarErrorCargaCatalogo = (mensajeError) => {
    contenedorItems.innerHTML = `
        <div class="tarjeta-error-carga">
            <h3>Error al cargar el catalogo</h3>
            <p>${mensajeError}</p>
            <button type="button" id="btn-restablecer-catalogo" class="btn-primario">Reintentar carga</button>
        </div>
    `

    if (typeof mostrarErrorCargaAdmin === "function") {
        mostrarErrorCargaAdmin(mensajeError)
    }

    const btnRestablecer = document.getElementById("btn-restablecer-catalogo")
    btnRestablecer.addEventListener("click", restablecerDatosIniciales)
}

const programarAvisoBienvenida = () => {
    if (temporizadorAvisoId !== null) {
        clearTimeout(temporizadorAvisoId)
    }

    temporizadorAvisoId = setTimeout(() => {
        if (listaVino.length === 0) {
            textoBannerAviso.innerHTML = `Promo del dia: cupon <strong>CAVA15</strong> (15% OFF adicional). Recordatorio: restablece el catalogo para comenzar a operar.`
            btnUsarCuponBanner.classList.add("oculto")
        } else {
            const vinosStockBajo = listaVino.filter((vino) => vino.stock <= 5).length
            const recordatorioStock =
                vinosStockBajo > 0
                    ? `Recordatorio de inventario: hay ${vinosStockBajo} etiqueta(s) con stock igual o menor a 5 unidades.`
                    : "Inventario al dia: todas las etiquetas cuentan con buen nivel de stock."

            textoBannerAviso.innerHTML = `Usa el cupon <strong>CAVA15</strong> para sumar un <strong>15% OFF adicional</strong> en la venta de hoy. ${recordatorioStock}`
            btnUsarCuponBanner.classList.remove("oculto")
        }

        bannerAviso.classList.remove("oculto")
    }, demoraAviso)
}

const mostrarMensajeCupon = (texto, claseMensaje) => {
    mensajeCupon.textContent = texto
    mensajeCupon.className = claseMensaje !== "" ? `mensaje-estado ${claseMensaje}` : "mensaje-estado"
}

const gestionarCupon = (codigoIngresado) => {
    const codigoNormalizado = codigoIngresado.trim().toUpperCase()
    const cuponEncontrado = cuponesDisponibles[codigoNormalizado]

    if (codigoNormalizado === "") {
        cuponActivo = null
        mostrarMensajeCupon("Se quito el cupon de descuento.", "")
    } else if (cuponEncontrado) {
        cuponActivo = cuponEncontrado
        inputCupon.value = cuponEncontrado.codigo
        mostrarMensajeCupon(`Cupon ${cuponEncontrado.codigo} aplicado (${cuponEncontrado.porcentaje}% OFF).`, "mensaje-exito")
    } else {
        cuponActivo = null
        mostrarMensajeCupon("El cupon ingresado no es valido.", "mensaje-error")
    }

    actualizarTotalesDOM()
}

const crearTarjetaVino = (vino) => {
    const { nombre, precio, cepa, stock } = vino
    const sinStock = stock === 0

    const textoStock = sinStock ? "Sin stock" : `Stock disponible: ${stock}`
    const claseBoton = sinStock ? "btn-deshabilitado btn-comprar" : "btn-primario btn-comprar"

    const tarjeta = document.createElement("article")
    tarjeta.className = "card-vino"
    tarjeta.innerHTML = `
        <div>
            <span class="etiqueta-cepa">${cepa}</span>
            <h3>${nombre}</h3>
        </div>
        <div>
            <p class="precio-vino">$${precio.toFixed(2)}</p>
            <p class="precio-iva">Con IVA: $${vino.calcularPrecioConIva().toFixed(2)}</p>
            <p class="stock-vino">${textoStock}</p>
        </div>
        <button type="button" class="${claseBoton}">Agregar al carrito</button>
    `

    const elementoStock = tarjeta.querySelector(".stock-vino")
    const botonComprar = tarjeta.querySelector(".btn-comprar")

    if (sinStock) {
        elementoStock.classList.add("sin-stock")
        botonComprar.disabled = true
    }

    botonComprar.addEventListener("click", () => {
        agregarProductoAlCarrito(vino)
    })

    return tarjeta
}

const renderizarCatalogo = (vinosARenderizar) => {
    contenedorItems.innerHTML = ""

    if (vinosARenderizar.length === 0) {
        contenedorItems.innerHTML = `<p class="texto-vacio">No se encontraron vinos con los criterios seleccionados.</p>`
    } else {
        vinosARenderizar.forEach((vino) => {
            contenedorItems.appendChild(crearTarjetaVino(vino))
        })
    }
}

const aplicarFiltros = () => {
    const textoBuscado = inputBusqueda.value.trim().toLowerCase()
    const cepaSeleccionada = selectFiltroCepa.value

    const vinosFiltrados = listaVino.filter((vino) => {
        const coincideNombre = vino.nombre.toLowerCase().includes(textoBuscado)
        const coincideCepa = cepaSeleccionada === "todas" || vino.cepa === cepaSeleccionada
        return coincideNombre && coincideCepa
    })

    renderizarCatalogo(vinosFiltrados)
}

const actualizarVista = () => {
    guardarCatalogo()
    guardarCarrito()
    aplicarFiltros()
    if (typeof renderizarInventarioAdmin === "function") {
        renderizarInventarioAdmin()
    }
    renderizarCarrito()
}

const buscarItemEnCarrito = (vino) => carrito.find((item) => item.vino.id === vino.id)

const sumarVinoEnCarrito = (vino) => {
    const itemExistente = buscarItemEnCarrito(vino)

    if (itemExistente) {
        itemExistente.cantidad = itemExistente.cantidad + 1
    } else {
        carrito.push({ vino: vino, cantidad: 1 })
    }
}

const agregarProductoAlCarrito = (vino) => {
    if (vino.descontarStock(1)) {
        sumarVinoEnCarrito(vino)
        contenedorComprobante.classList.add("oculto")
        actualizarVista()
        mostrarToastCarrito("Producto agregado al carrito")
    }
}

const eliminarDelCarrito = (vino) => {
    const item = buscarItemEnCarrito(vino)

    if (item) {
        vino.reponerStock(item.cantidad)
        carrito = carrito.filter((itemCarrito) => itemCarrito.vino.id !== vino.id)
        actualizarVista()
        mostrarToastCarrito("Se quito el producto del carrito")
    }
}

const quitarUnidadDelCarrito = (vino) => {
    const item = buscarItemEnCarrito(vino)

    if (item && item.cantidad > 1) {
        vino.reponerStock(1)
        item.cantidad = item.cantidad - 1
        actualizarVista()
        mostrarToastCarrito("Se quito el producto del carrito")
    } else if (item) {
        eliminarDelCarrito(vino)
    }
}

const vaciarCarritoCompleto = () => {
    carrito.forEach((item) => {
        item.vino.reponerStock(item.cantidad)
    })
    carrito = []
    actualizarVista()
}

const confirmarVaciarCarrito = () => {
    if (carrito.length === 0) {
        Swal.fire({
            title: "Carrito vacio",
            text: "No hay productos en el carrito para vaciar.",
            icon: "info",
            confirmButtonText: "OK"
        })
    } else {
        Swal.fire({
            title: "¿Vaciar el carrito?",
            text: "Los vinos volveran al stock disponible del catalogo.",
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Si, vaciar",
            cancelButtonText: "Cancelar"
        }).then((resultado) => {
            if (resultado.isConfirmed) {
                vaciarCarritoCompleto()
                Swal.fire({
                    title: "Carrito vaciado",
                    text: "Se vacio el carrito y se repuso el stock.",
                    icon: "success",
                    confirmButtonText: "OK"
                })
            }
        })
    }
}

const formatearTiempo = (totalSegundos) => {
    const minutos = Math.floor(totalSegundos / 60)
    const segundos = totalSegundos % 60
    const textoMinutos = minutos < 10 ? `0${minutos}` : `${minutos}`
    const textoSegundos = segundos < 10 ? `0${segundos}` : `${segundos}`
    return `${textoMinutos}:${textoSegundos}`
}

const actualizarVistaTemporizadorCarrito = () => {
    textoTemporizadorCarrito.textContent = formatearTiempo(segundosRestantesCarrito)

    if (segundosRestantesCarrito <= 60) {
        contenedorTemporizadorCarrito.classList.add("temporizador-alerta")
    } else {
        contenedorTemporizadorCarrito.classList.remove("temporizador-alerta")
    }
}

const detenerTemporizadorCarrito = () => {
    if (intervaloCarritoId !== null) {
        clearInterval(intervaloCarritoId)
        intervaloCarritoId = null
    }

    segundosRestantesCarrito = tiempoReserva
    contenedorTemporizadorCarrito.classList.remove("temporizador-alerta")
    contenedorTemporizadorCarrito.classList.add("oculto")
}

const iniciarTemporizadorCarrito = () => {
    segundosRestantesCarrito = tiempoReserva
    actualizarVistaTemporizadorCarrito()
    contenedorTemporizadorCarrito.classList.remove("oculto")

    intervaloCarritoId = setInterval(() => {
        segundosRestantesCarrito = segundosRestantesCarrito - 1

        if (segundosRestantesCarrito > 0) {
            actualizarVistaTemporizadorCarrito()
        } else {
            vaciarCarritoCompleto()
            Swal.fire({
                title: "Tiempo agotado",
                text: "Se agotaron los 5 minutos para finalizar la venta. El carrito fue vaciado y el stock volvio al catalogo.",
                icon: "warning",
                confirmButtonText: "OK"
            })
        }
    }, 1000)
}

const gestionarTemporizadorCarrito = () => {
    if (carrito.length === 0) {
        detenerTemporizadorCarrito()
    } else if (intervaloCarritoId === null) {
        iniciarTemporizadorCarrito()
    }
}

const calcularSubtotal = () =>
    carrito.reduce((acumulador, item) => acumulador + item.vino.precio * item.cantidad, 0)

const calcularTotalConIva = () =>
    carrito.reduce((acumulador, item) => acumulador + item.vino.calcularPrecioConIva() * item.cantidad, 0)

const calcularDescuentoCupon = (totalConIva) =>
    cuponActivo ? totalConIva - aplicarDescuento(totalConIva, cuponActivo.porcentaje) : 0

const calcularMontoFinalSegunPago = (montoBase) => {
    let totalFinal = montoBase

    if (selectPago.value === "efectivo") {
        totalFinal = aplicarDescuento(montoBase, 10)
    } else if (selectPago.value === "credito") {
        totalFinal = montoBase * 1.15
    }

    return totalFinal
}

const obtenerTextoMetodoPago = () => {
    let descripcionPago = "Tarjeta de Debito (Precio lista)"

    if (selectPago.value === "efectivo") {
        descripcionPago = "Efectivo / Transferencia (10% OFF)"
    } else if (selectPago.value === "credito") {
        descripcionPago = "Tarjeta de Credito 3 cuotas (+15%)"
    }

    return descripcionPago
}

const actualizarTotalesDOM = () => {
    const subtotal = calcularSubtotal()
    const totalConIva = calcularTotalConIva()
    const iva = totalConIva - subtotal
    const descuentoCupon = calcularDescuentoCupon(totalConIva)
    const montoConCupon = totalConIva - descuentoCupon
    const totalFinal = calcularMontoFinalSegunPago(montoConCupon)

    textoSubtotal.textContent = `$${subtotal.toFixed(2)}`
    textoIva.textContent = `$${iva.toFixed(2)}`
    textoTotalIva.textContent = `$${totalConIva.toFixed(2)}`

    if (cuponActivo) {
        etiquetaDescuentoCupon.textContent = `Cupon (${cuponActivo.codigo} - ${cuponActivo.porcentaje}%):`
        textoDescuentoCupon.textContent = `-$${descuentoCupon.toFixed(2)}`
        filaDescuentoCupon.classList.remove("oculto")
    } else {
        filaDescuentoCupon.classList.add("oculto")
    }

    textoTotalFinal.textContent = `$${totalFinal.toFixed(2)}`
}

const crearFilaCarrito = (item) => {
    const { vino, cantidad } = item
    const { nombre, precio, stock } = vino

    const fila = document.createElement("div")
    fila.className = "item-carrito"
    fila.innerHTML = `
        <span>${nombre} <small>($${precio.toFixed(2)} c/u)</small></span>
        <div class="controles-cantidad">
            <button type="button" class="btn-cantidad btn-restar">-</button>
            <span class="cantidad">${cantidad}</span>
            <button type="button" class="btn-cantidad btn-sumar">+</button>
            <button type="button" class="btn-quitar">X</button>
        </div>
    `

    const botonRestar = fila.querySelector(".btn-restar")
    const botonSumar = fila.querySelector(".btn-sumar")
    const botonQuitar = fila.querySelector(".btn-quitar")

    if (stock === 0) {
        botonSumar.disabled = true
    }

    botonRestar.addEventListener("click", () => {
        quitarUnidadDelCarrito(vino)
    })
    botonSumar.addEventListener("click", () => {
        agregarProductoAlCarrito(vino)
    })
    botonQuitar.addEventListener("click", () => {
        eliminarDelCarrito(vino)
    })

    return fila
}

const renderizarCarrito = () => {
    contenedorCarrito.innerHTML = ""

    if (carrito.length === 0) {
        contenedorCarrito.innerHTML = `<p class="texto-vacio">El carrito esta vacio.</p>`
    } else {
        carrito.forEach((item) => {
            contenedorCarrito.appendChild(crearFilaCarrito(item))
        })
    }

    gestionarTemporizadorCarrito()
    actualizarTotalesDOM()
}

const finalizarVenta = () => {
    if (carrito.length > 0) {
        const nombreIngresado = inputCliente.value.trim()
        const nombreCliente = nombreIngresado === "" ? "Consumidor Final" : nombreIngresado

        const subtotal = calcularSubtotal()
        const totalConIva = calcularTotalConIva()
        const iva = totalConIva - subtotal
        const descuentoCupon = calcularDescuentoCupon(totalConIva)
        const montoConCupon = totalConIva - descuentoCupon
        const totalFinal = calcularMontoFinalSegunPago(montoConCupon)
        const textoMetodoPago = obtenerTextoMetodoPago()

        const detalleCuponHTML = cuponActivo
            ? `<p>Descuento cupon (${cuponActivo.codigo} - ${cuponActivo.porcentaje}%): -$${descuentoCupon.toFixed(2)}</p>`
            : ""

        contenedorComprobante.innerHTML = `
            <h3>Comprobante de Venta</h3>
            <p><strong>Cliente:</strong> ${nombreCliente}</p>
            <p><strong>Forma de pago:</strong> ${textoMetodoPago}</p>
            <ul class="lista-comprobante"></ul>
            <hr>
            <p>Subtotal: $${subtotal.toFixed(2)}</p>
            <p>IVA (21%): $${iva.toFixed(2)}</p>
            ${detalleCuponHTML}
            <p><strong>Total Final Abonado: $${totalFinal.toFixed(2)}</strong></p>
        `

        const listaComprobante = contenedorComprobante.querySelector(".lista-comprobante")
        carrito.forEach((item) => {
            const { vino, cantidad } = item
            const { nombre, cepa, precio } = vino
            const itemLista = document.createElement("li")
            itemLista.textContent = `${cantidad} x ${nombre} (${cepa}) - $${(precio * cantidad).toFixed(2)}`
            listaComprobante.appendChild(itemLista)
        })

        contenedorComprobante.classList.remove("oculto")
        carrito = []
        cuponActivo = null
        inputCupon.value = ""
        mostrarMensajeCupon("", "")
        guardarCarrito()
        renderizarCarrito()

        Swal.fire({
            title: "Venta finalizada!",
            text: "Venta finalizada con exito",
            icon: "success",
            confirmButtonText: "OK"
        })
    } else {
        Swal.fire({
            title: "Carrito vacio",
            text: "Agrega al menos un vino al carrito antes de finalizar la venta.",
            icon: "warning",
            confirmButtonText: "OK"
        })
    }
}

const iniciarSimulador = async () => {
    let cargaExitosa = false
    establecerControlesHabilitados(false)
    mostrarEstadoCargaCatalogo()

    try {
        await esperarDemora(demoraCarga)
        const respuesta = await fetch(urlProductos)

        if (!respuesta.ok) {
            throw new Error(`No se pudieron obtener los productos (codigo HTTP ${respuesta.status}).`)
        }

        const datosJson = await respuesta.json()
        const catalogoDesdeJson = construirCatalogoDesdeDatos(
            datosJson,
            "El archivo data/productos.json debe contener un listado de productos."
        )

        if (catalogoDesdeJson.length === 0) {
            throw new Error("El archivo data/productos.json no contiene productos disponibles.")
        }

        listaVino = sincronizarCatalogoConStorage(catalogoDesdeJson)
        carrito = recuperarCarrito()
        guardarCatalogo()
        renderizarCatalogo(listaVino)
        if (typeof renderizarInventarioAdmin === "function") {
            renderizarInventarioAdmin()
        }
        cargaExitosa = true
    } catch (error) {
        listaVino = []
        carrito = []
        const mensajeError = obtenerMensajeErrorCarga(error)
        mostrarErrorCargaCatalogo(mensajeError)

        Swal.fire({
            title: "Error al cargar productos",
            text: mensajeError,
            icon: "error",
            confirmButtonText: "OK"
        })
    } finally {
        ocultarEstadoCargaCatalogo()
        establecerControlesHabilitados(cargaExitosa)
        renderizarCarrito()
        programarAvisoBienvenida()
    }
}

btnVistaTienda.addEventListener("click", mostrarVistaTienda)
inputBusqueda.addEventListener("keyup", aplicarFiltros)
selectFiltroCepa.addEventListener("change", aplicarFiltros)

btnLimpiarFiltros.addEventListener("click", () => {
    inputBusqueda.value = ""
    selectFiltroCepa.value = "todas"
    renderizarCatalogo(listaVino)
})

selectPago.addEventListener("change", actualizarTotalesDOM)
btnVaciarCarrito.addEventListener("click", confirmarVaciarCarrito)
btnFinalizarVenta.addEventListener("click", finalizarVenta)

btnAplicarCupon.addEventListener("click", () => {
    gestionarCupon(inputCupon.value)
})

btnUsarCuponBanner.addEventListener("click", () => {
    gestionarCupon("CAVA15")
    mostrarVistaTienda()
    bannerAviso.classList.add("oculto")
})

btnCerrarBanner.addEventListener("click", () => {
    bannerAviso.classList.add("oculto")
})

iniciarSimulador()
