function usarVertexAiConServiceAccount(fileId) {
  //fileId = "1dsHQ_RhNwE9H2fFDTCDonm6gY9m8syFF";
  const project = 'pe-lowcodeinterno-cld-01';
  const location = 'us-central1';
  const modelId = 'gemini-2.5-flash'; 
  //https://drive.google.com/file/d/1Cvr6fdoCwbtsoIL06i_bBeR1VM7lpprq/view?usp=drive_link
  //const fileId = '1Cvr6fdoCwbtsoIL06i_bBeR1VM7lpprq';

  //
  // --- CONFIGURACIÓN DEL PROMPT ---
  const instruccionesSistema = `1. Analiza el siguien código que se está pasando.
2. Está dividido en apartados. Cada apartado se identifica con '-------------------apartado----------'.
3. Tienes que devolver un arreglo que contenga un objeto por cada apartado que se está solicitando. Es decir, tu arreglo va a tener un objeto 'code', otro 'operaciones' y así sucesivamente.
4. Las propiedades de cada uno de esos objetos se describen a continuación.
5. Sólo devuelve lo que se está pidiendo y nada más.
6. No devuelvas ninguna palabra que no se te esté pidiendo: no 'json', no 'aquí está el resultado'.
7. Tampoco devuelcas formato markdown. Únicamente texto. 
8. Los nombres de las propiedades de los objetos json que vas a devolver SIEMPRE deben empezar con minúsculas y usa exclusivamente los que se te están indicando.
9. Si los nombres de las propiedades se componen de más de dos palabras, usa camelcase, pero siempre comenzando con mayúscula.
10. Cuando vayas a explicar fragmentos de código, no uses backticks, ni '', mejor usa *.
11. No uses caracteres de formato de texto como saltos de linea ni demás cosas que se te piden.`;
  const instruccionesEspecificas = `-----------------------------------------------------code-------------------------------------------------
1. Describe el flujo y el orden en el que se van ejecutando las funciones.
2. Para cada función indica (si aplica, no te inventes cosas):
- parámetros.
- servicios o bibliotecas de apps script que usa
- métodos que tiene anidados y cómo se manejan las exepciones.
3. Devuelve toda la solicitud en un arreglo de objetos JSON.
4. Cada objeto json debe tener la siguiente estructura (un objeto por cada función).
{
  "nombreFuncion":"nombre de la función",
  "descripcionFuncion":"descripción de la función",
  "parametros":[{"parametroUno":"descripcion"},{"parametroDos":"descripcion"},...,{"parametroN":"descripcion"}],
  "servicios":["servicioUno","servicioDos",...,"servicioN"],
  "metodosAnidados":["metodoUno","metodoDos",...,"metodoN"]
  "descripcionManejoExcepciones":"descripción"
}


-----------------------------------------------------operaciones---------------------------------------
1. Describe cada uno de los métodos.
2. Para cada función indica:
- parámetros
- servicios o bibliotecas de apps script que usa que usa
- métodos que tiene anidados y cómo se manejan las exepciones.
3. Devuelve toda la solicitud en un arreglo de objetos JSON.
4. Cada objeto json debe tener la siguiente estructura (un objeto por cada función):
{
  "nombreFuncion":"nombre de la función",
  "descripcionFuncion":"descripción de la función",
  "parametros":[{"parametroUno":"descripcion"},{"parametroDos":"descripcion"},...,{"parametroN":"descripcion"}],
  "servicios":["servicioUno","servicioDos",...,"servicioN"],
  "metodosAnidados":["metodoUno","metodoDos",...,"metodoN"]
  "descripcionManejoExcepciones":"descripción"
}


--------------------------------------------utils----------------------------------------------------------------
1. Describe cada uno de los métodos.
2. Para cada función indica:
- Parámetros.
- Servicios o bibliotecas de apps script que usa que usa.
- Métodos que tiene anidados y cómo se manejan las exepciones.
3. Devuelve toda la solicitud en un un arreglo de objetos JSON.
4. Cada objeto json debe tener la siguiente estructura (un objeto por cada función):
{
  "nombreFuncion":"nombre de la función",
  "descripcionFuncion":"descripción de la función",
  "parametros":[{"parametroUno":"descripcion"},{"parametroDos":"descripcion"},...,{"parametroN":"descripcion"}],
  "servicios":["servicioUno","servicioDos",...,"servicioN"],
  "metodosAnidados":["metodoUno","metodoDos",...,"metodoN"]
  "descripcionManejoExcepciones":"descripción"
}

-----------------------------------------Variables----------------------------------------------------------------
1. Escribe el nombre de cada una de las variables.
2. Describe qué es lo que hace cada una teniendo en cuenta sus apariciones en el código.
3. Devuelve un objeto JSON con la siguiente estructura por cada una de las variables:
{
  "nombreVariable":"nombre de la función",
  "descripcionVariable":"descripción de la función"
}

---------------------------------------Descripción---------------------------------------------------------------
1. Con base en todo lo que haz analizado, haz una descripción técnica de todo el proyecto.
2. No intentes deducir las reglas del negocio, pero sí haz énfasis en los aspectos técnicos que puedan ayudar a un desarrollador a entender cómo se estructura y cuáles son los componentes del proyecto.
3. Usa todo el código y el manifiesto indicado en la información proporcionada.
4. Devuelve esta descripción en la siguiente estructura.
{
  "descripcion":"contenido de la descripcion"
}`;
  // --------------------------------

  const token = getServiceAccountToken();
  if (!token) return;

  const repoContent = DriveApp.getFileById(fileId).getBlob().getDataAsString();
  const nombreArchivo = DriveApp.getFileById(fileId).getName();
  
  const baseUrl = `https://${location}-aiplatform.googleapis.com/v1/projects/${project}/locations/${location}`;
  const modelPath = `projects/${project}/locations/${location}/publishers/google/models/${modelId}`;

  try {
    // 1. CREAR EL CACHÉ CON INSTRUCCIONES DE SISTEMA
    const cacheUrl = `${baseUrl}/cachedContents`;
    const cachePayload = {
      "model": modelPath,
      "systemInstruction": {
        "parts": [{ "text": instruccionesSistema }]
      },
      "contents": [{
        "role": "user",
        "parts": [{ "text": repoContent }]
      }],
      "ttl": "3600s"
    };

    const cacheResponse = UrlFetchApp.fetch(cacheUrl, {
      method: "post",
      contentType: "application/json",
      headers: { Authorization: "Bearer " + token },
      payload: JSON.stringify(cachePayload),
      muteHttpExceptions: true
    });

    const cacheData = JSON.parse(cacheResponse.getContentText());
    if (cacheResponse.getResponseCode() !== 200) {
      Logger.log('Error creando caché: ' + cacheResponse.getContentText());
      return;
    }

    const cacheName = cacheData.name;
    Logger.log('Caché listo: ' + cacheName);

    // 2. HACER LA PREGUNTA ESPECÍFICA (Generate Content)
    const predictUrl = `https://${location}-aiplatform.googleapis.com/v1/${modelPath}:generateContent`;
    const predictPayload = {
      "contents": [{
        "role": "user",
        "parts": [{ "text": instruccionesEspecificas }]
      }],
      "cachedContent": cacheName
    };

    const predictResponse = UrlFetchApp.fetch(predictUrl, {
      method: "post",
      contentType: "application/json",
      headers: { Authorization: "Bearer " + token },
      payload: JSON.stringify(predictPayload),
      muteHttpExceptions: true
    });

    const finalResult = JSON.parse(predictResponse.getContentText());
    
    if (finalResult.candidates && finalResult.candidates[0].content.parts[0].text) {
      Logger.log('--- ANÁLISIS DE GEMINI ---');
      //Logger.log(finalResult.candidates[0].content.parts[0].text);
      //let resultado = JSON.parse(finalResult.candidates[0].content.parts[0].text);
      let resultado = finalResult.candidates[0].content.parts[0].text;
      //DocumentApp.openById("1X-p-5RJBEmmXbcVVkGfn9JCFrZQHdmsRxPOfWrHNEaI").getBody().replaceText("json",resultado);
      //Logger.log(resultado);
      //Logger.log(resultado[4]);
      creacionManual(JSON.parse(resultado),nombreArchivo);
    } else {
      Logger.log('Respuesta inesperada: ' + predictResponse.getContentText());
    }

  } catch (e) {
    Logger.log('Error: ' + e.toString());
    Logger.log('Error: ' + e.stack);
  }
}



function creacionManual(arregloCodigo,nombreArchivo) {
  let destinationFolder = DriveApp.getFolderById(ID_DESTINATION_FOLDER);
  let nuevoTemplateId = DriveApp.getFileById(TEMPLATE)
    .makeCopy()
    .moveTo(destinationFolder)
    .getId();


  let nuevoTemplate = DocumentApp.openById(nuevoTemplateId);
  let bodyNuevoTemplate = nuevoTemplate.getBody();
  Logger.log("---------------------------------Variables--------------------------------------");

  for (let i = 0; i < arregloCodigo.length; i++) {
    //Logger.log(i);
    //Logger.log(arregloCodigo[2].utils);
  }
  Logger.log(arregloCodigo[2].utils);
  sustituirDescripcion(bodyNuevoTemplate, arregloCodigo[4].descripcion);
  generarTablaVariables(bodyNuevoTemplate,arregloCodigo[3].variables)
  generarTablas(bodyNuevoTemplate, arregloCodigo[0].code, "id_code");
  generarTablas(bodyNuevoTemplate, arregloCodigo[1].operaciones, "id_operaciones");
  generarTablas(bodyNuevoTemplate, arregloCodigo[2].utils, "id_utils");

  nuevoTemplate.setName(nombreArchivo); 

}

function sustituirDescripcion(cuerpoDocumento, descripcion) {


  // 2. Definir el texto a buscar y el nuevo texto
  const textoABuscar = "descripcion"; // Cambia esto por lo que quieres buscar
  const textoNuevo = descripcion;    // Cambia esto por el reemplazo

  // 3. Ejecutar el reemplazo
  // Nota: replaceText utiliza expresiones regulares de JS de forma interna
  cuerpoDocumento.replaceText(textoABuscar, textoNuevo);

  // 4. (Opcional) Guardar y aplicar los cambios inmediatamente
  //doc.saveAndClose();
}

function generarTablas(documento, objeto, idTabla) {

  formatoParametros(objeto[0].parametros);
  //throw new Error("error");
  let parametrosFormateados = "";
  //const body = documento.getBody();
  let tabla = buscarTablaPorMarcador(documento, idTabla);


  if (objeto.length == 1) {

    //const primeraTabla = documento.getTables()[numeroTabla];

    // Acceder a la fila 1, columna 2 (Segunda fila, tercera columna)
    let celda = tabla.getCell(0, 1);
    celda.setText(objeto[0].nombreFuncion);

    celda = tabla.getCell(1, 1);
    celda.setText(objeto[0].descripcionFuncion);

    celda = tabla.getCell(2, 1);
    parametrosFormateados = formatoParametros(objeto[0].parametros)
    celda.setText(parametrosFormateados);

    celda = tabla.getCell(3, 1);
    celda.setText(objeto[0].servicios);

    celda = tabla.getCell(4, 1);
    celda.setText(objeto[0].metodosAnidados);

    celda = tabla.getCell(5, 1);
    celda.setText(objeto[0].descripcionManejoExcepciones);

    // Opcional: darle formato solo a esa celda
    celda.getChild(0).asParagraph().setAlignment(DocumentApp.HorizontalAlignment.JUSTIFY);
  }
  else {

    let contador = 0;
    while (contador < objeto.length) {
      const nuevaTabla = tabla.copy();

      let celda = nuevaTabla.getCell(0, 1);
      celda.setText(objeto[contador].nombreFuncion);

      celda = nuevaTabla.getCell(1, 1);
      celda.setText(objeto[contador].descripcionFuncion);

      celda = nuevaTabla.getCell(2, 1);
      parametrosFormateados = formatoParametros(objeto[contador].parametros)
      celda.setText(parametrosFormateados);

      celda = nuevaTabla.getCell(3, 1);
      celda.setText(objeto[contador].servicios);

      celda = nuevaTabla.getCell(4, 1);
      celda.setText(objeto[contador].metodosAnidados);

      celda = nuevaTabla.getCell(5, 1);
      celda.setText(objeto[contador].descripcionManejoExcepciones);

      // Opcional: darle formato solo a esa celda
      celda.getChild(0).asParagraph().setAlignment(DocumentApp.HorizontalAlignment.JUSTIFY);

      const indiceMolde = documento.getChildIndex(tabla);
      documento.insertTable(indiceMolde + 1 + contador, nuevaTabla);

      // Opcional: un pequeño espacio entre ellas
      documento.insertParagraph(indiceMolde + 2 + contador, "");

      contador++;
    }

    tabla.removeFromParent();
  }

}

function generarTablaVariables(documento, objeto) {
  let parametrosFormateados = "";
  let tabla = buscarTablaPorMarcador(documento, "tabla_variables");

  if (!tabla) {
    Logger.log("No se encontró la tabla con el marcador 'tabla_variables'");
    return;
  }

  // 1. Recorrer el arreglo (objeto) para insertar los datos
  objeto.forEach(item => {
    // Creamos una nueva fila al final de la tabla
    let fila = tabla.appendTableRow();

    // Insertamos el nombre de la variable en la primera columna (índice 0)
    // e insertamos la descripción en la segunda columna (índice 1)
    fila.appendTableCell(item.nombreVariable);
    fila.appendTableCell(item.descripcionVariable);
  });

  // 2. Eliminar la fila del identificador (la fila inicial que tiene el marcador)
  // Normalmente es la primera fila de la tabla (índice 0)
  tabla.removeRow(0);
}





