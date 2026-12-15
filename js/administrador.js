const vistaAdmin = document.getElementById("vista-admin")
const btnVistaAdmin = document.getElementById("btn-vista-admin")
const estadoCargaAdmin = document.getElementById("estado-carga-admin")
const contenedorInventarioAdmin = document.getElementById("contenedor-inventario-admin")
const inputNombre = document.getElementById("input-nombre")
const selectCepa = document.getElementById("select-cepa")
const inputPrecio = document.getElementById("input-precio")
const inputStock = document.getElementById("input-stock")
const btnAgregarVino = document.getElementById("btn-agregar-vino")
const mensajeAlta = document.getElementById("mensaje-alta")

const mostrarVistaAdmin = () => {
    vistaTienda.classList.add("oculto")
    vistaAdmin.classList.remove("oculto")
    btnVistaAdmin.classList.add("btn-nav-activo")
    btnVistaTienda.classList.remove("btn-nav-activo")
}

const establecerControlesAdminHabilitados = (habilitado) => {
    const controlesAdmin = [
        inputNombre,
        selectCepa,
        inputPrecio,
        inputStock,
        btnAgregarVino
    ]

    controlesAdmin.forEach((control) => {
        control.disabled = !habilitado
    })
}

const mostrarEstadoCargaAdmin = () => {
    contenedorInventarioAdmin.innerHTML = ""
    estadoCargaAdmin.classList.remove("oculto")
}

const ocultarEstadoCargaAdmin = () => {
    estadoCargaAdmin.classList.add("oculto")
}

const mostrarErrorCargaAdmin = (mensajeError) => {
    contenedorInventarioAdmin.innerHTML = `<p class="mensaje-error">${mensajeError}</p>`
}

const crearFilaInventarioAdmin = (vino) => {
    const { nombre, cepa, precio, stock } = vino
    const claseStock = stock === 0 ? "stock-vino sin-stock" : "stock-vino"

    const fila = document.createElement("div")
    fila.className = "fila-inventario-admin"
    fila.innerHTML = `
        <div class="info-vino-admin">
            <strong>${nombre}</strong>
            <span class="etiqueta-cepa">${cepa}</span>
        </div>
        <div class="detalle-stock-admin">
            <p>$${precio.toFixed(2)} <small>(IVA inc: $${vino.calcularPrecioConIva().toFixed(2)})</small></p>
            <p class="${claseStock}">Stock actual: ${stock}</p>
        </div>
    `

    return fila
}

const renderizarInventarioAdmin = () => {
    contenedorInventarioAdmin.innerHTML = ""

    if (listaVino.length === 0) {
        contenedorInventarioAdmin.innerHTML = `<p class="texto-vacio">No hay vinos cargados en el inventario.</p>`
    } else {
        listaVino.forEach((vino) => {
            contenedorInventarioAdmin.appendChild(crearFilaInventarioAdmin(vino))
        })
    }
}

const obtenerSiguienteId = () => {
    let mayorId = 0
    listaVino.forEach((vino) => {
        if (vino.id > mayorId) {
            mayorId = vino.id
        }
    })
    return mayorId + 1
}

const mostrarMensajeAlta = (texto, claseMensaje) => {
    mensajeAlta.textContent = texto
    mensajeAlta.className = `mensaje-estado ${claseMensaje}`
}

const limpiarInputsAlta = () => {
    inputNombre.value = ""
    selectCepa.value = ""
    inputPrecio.value = ""
    inputStock.value = ""
}

const buscarVinoPorNombreYCepa = (nombre, cepa) =>
    listaVino.find(
        (vino) => vino.nombre.toLowerCase() === nombre.toLowerCase() && vino.cepa === cepa
    )

const registrarVinoAdmin = () => {
    const nombre = inputNombre.value.trim()
    const cepa = selectCepa.value
    const precio = parseFloat(inputPrecio.value)
    const stock = parseInt(inputStock.value)
    const datosBasicosValidos = nombre !== "" && cepa !== "" && !isNaN(stock) && stock > 0
    const vinoExistente = datosBasicosValidos ? buscarVinoPorNombreYCepa(nombre, cepa) : null

    if (!datosBasicosValidos) {
        mostrarMensajeAlta("Completa el nombre, selecciona una cepa e ingresa un stock mayor a 0.", "mensaje-error")
    } else if (vinoExistente) {
        vinoExistente.reponerStock(stock)
        limpiarInputsAlta()
        actualizarVista()
        mostrarMensajeAlta(
            `El vino "${vinoExistente.nombre}" (${vinoExistente.cepa}) ya existe: se sumaron ${stock} unidades al stock (total: ${vinoExistente.stock}).`,
            "mensaje-exito"
        )
    } else if (isNaN(precio) || precio <= 0) {
        mostrarMensajeAlta("Para dar de alta un vino nuevo debes ingresar un precio mayor a 0.", "mensaje-error")
    } else {
        const nuevoVino = new Vino(obtenerSiguienteId(), nombre, precio, cepa, stock)
        listaVino.push(nuevoVino)
        limpiarInputsAlta()
        actualizarVista()
        mostrarMensajeAlta(`Se agrego "${nuevoVino.nombre}" (${nuevoVino.cepa}) al catalogo.`, "mensaje-exito")
    }
}

btnVistaAdmin.addEventListener("click", mostrarVistaAdmin)
btnAgregarVino.addEventListener("click", registrarVinoAdmin)
