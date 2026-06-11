function formatoParametros(arregloParametros) {
  
  let nombreParametro = "";
  let descripcionParametro = "";
  let cadenaParametros = "";
  let cadenaParametrosReturn = "";

  for(let i = 0; i < arregloParametros.length; i++){
    nombreParametro = Object.keys(arregloParametros[i])[0];
    descripcionParametro = arregloParametros[i][nombreParametro];
    
    cadenaParametros = `- ${nombreParametro}: ${descripcionParametro}\n`
    cadenaParametrosReturn += cadenaParametros;
  }

 
  return cadenaParametrosReturn.slice(0, -1);;
}


function buscarTablaPorMarcador(body,marcador) {
  const tablas = body.getTables();
  
  for (let i = 0; i < tablas.length; i++) {
    // Buscamos si el texto del marcador está en algún lugar de la tabla
    if (tablas[i].getText().includes(marcador)) {
      return tablas[i];
    }
  }
  return null;
}


function extraerIdDeUrl(url) {
  var id = "";
  // Esta expresión regular busca patrones comunes de IDs de Drive
  var match = url.match(/[-\w]{25,}/);
  
  if (match && match.length > 0) {
    id = match[0];
  } else {
    throw new Error("No se pudo encontrar un ID válido en la URL proporcionada.");
  }
  
  Logger.log(id);
  return id;
}