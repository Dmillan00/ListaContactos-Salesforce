import { LightningElement, api, wire, track } from 'lwc';
import { NavigationMixin } from 'lightning/navigation'; // Capaicdad de navegar entre paginas 
import  {refreshApex} from '@salesforce/apex'; // recargar tabla
import getContacts from '@salesforce/apex/contactList.getContacts'; // clase apex
import deleteContact from '@salesforce/apex/contactList.deleteContact'; // clase apex
import {getRecord} from 'lightning/uiRecordApi'
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

const acciones =[ //Acciones de las filas
    {label:'Editar',name:'edit'},
    {label:'Borrar',name:'delete'}
]

const columnas = [ //Columnas de la lista
        {label: 'Nombre', fieldName : 'Name', sortable: true , value: 'Name'},
        {label: 'Telefono', fieldName : 'Phone', value: 'Phone'},
        {label: 'Email', fieldName : 'Email', value: 'Email'},
        {label: 'Rol', fieldName : 'Title', value: 'Title'}
        ]



export default class ContactsFromAccount extends NavigationMixin(LightningElement)  {
    @api recordId ; // Id de la cuenta
    @track columns = []; // Columnas que se muestran en la tabla
    @track columnasSeleccionada =['Name','Email'] //Se añade Name y email como Columnas por defecto 
    opcionesListBox = columnas //Columnas disponibles para mostrar
    sortedBy; // guarda la columna por la que se ordena
    sortedDirection = 'asc'
    listaContactos =[]
    listaContactosBusqueda =[] //Lista que se filtra al buscar un contacto
    wiredResult; // Registros de apex
    @track mostrarOpciones = false
    busqueda;
    
    //Mensaje Pop up
    mostrarMensaje(titulo,msj){
    let evento = new ShowToastEvent({
        title: titulo,
        message: msj,
        variant: 'success'
    });
    this.dispatchEvent(evento)
}

    
    //obtiene los contactos desde apex
    @wire(getContacts, { idAccounts: '$recordId' })
    wiredContacts(result) {
        this.wiredResult = result; 
        if (result.data) {
            this.listaContactos = result.data;
            this.contactosCopia = result.data
            this.listaContactosBusqueda = result.data

        }
    }


    // Al detectar algun cambio en la cuenta se ejecuta y actualiza los datos
    @wire(getRecord, { recordId: '$recordId', fields: ['Account.Id'] })
    wiredAccount() {
        refreshApex(this.wiredResult);
    }

    //-------- Ordenar ----------
    sort(event){
        this.sortedBy= event.detail.fieldName //Columna pulsada
        this.sortedDirection = event.detail.sortDirection // direccion
        this.sortData(this.sortedBy,this.sortedDirection)
    }

    sortData(fieldName, direction){
        let contactosData = JSON.parse(JSON.stringify(this.listaContactos))

        let directionSort = direction ==='asc' ? 1:-1;

    contactosData.sort((x, y) => {
        // Obtenemos los valores de las dos filas a comparar (x e y)
        let valX = x[fieldName] ? x[fieldName].toLowerCase() : '';
        let valY = y[fieldName] ? y[fieldName].toLowerCase() : '';

        // invertir el orden 
        return directionSort * ((valX > valY) - (valY > valX));
    });

    //Sobreescribimos la variable que usa la tabla para que se refresque la vista
    this.listaContactos = contactosData;

    }

    // ------- Editar y eliminar -----------
    accionesEnLista(event){
        let row = event.detail.row
        let accion = event.detail.action.name
        switch (accion) {
            // eliminar
            case 'delete':
                deleteContact({idContact: row.Id}) //Llamar funcion de la clase apex
                .then(() =>{
                    refreshApex(this.wiredResult);//Actualizar tabla
                     this.mostrarMensaje("Contacto eliminado", "Se ha eliminado el contacto correctamente")
                })
               
                break;
            //editar
            case 'edit':
                this[NavigationMixin.Navigate]({
                    type: 'standard__recordPage',
                    attributes: {
                        recordId:      row.Id, //Contacto a editar
                        objectApiName: 'Contact', // Objeto
                        actionName:    'edit' //accion
                    }
                });
                break;
        
            default:
                break;
        }
    }

    // ------- Crear Contacto ---------
    crearContacto(){
        this[NavigationMixin.Navigate]({
            type: 'standard__objectPage',
            attributes:{
                 objectApiName: 'Contact', // Objeto
                        actionName: 'new' //accion
            },
        
        state:{
            defaultFieldValues: `AccountId=${this.recordId}`
        }

        });
   
   
    }

    // -------------- Actualizar dinamicamente las columnas ---------------

    //Llamar a la tabla al momento de cargar la pagina
   connectedCallback() {
        this.actualizarColumnas();
    }

    columnaDinamica(event){
        this.columnasSeleccionada = event.detail.value
        this.actualizarColumnas()
    }

    actualizarColumnas(){
         //Guarda las columnas seleccionas por el usuario filtrando por las guardadas en el modelo base
   
        let seleccionadas = columnas.filter(col => this.columnasSeleccionada.includes(col.value))

        //Se guarda en el array columnas, las columnas filtradas y se añade a cada una las acciones ya definidas
        this.columns = [...seleccionadas, {
                type: 'action',
                typeAttributes: { rowActions: acciones }
            }];
     };
 
     mostrarConfiguracionColumnas(){
        this.mostrarOpciones = !this.mostrarOpciones
    }

    //----- Buscar regsitros dentro del listado ------c/contactsFromAccount

   buscarContacto(event) {
        this.busqueda = event.target.value.toLowerCase(); // valor que se ingresa por input

        if (this.busqueda) {
            // Filtramos usando la lista y lo convertimos a minuscula
            this.listaContactos = this.listaContactosBusqueda.filter(c => {
                // Buscamos en Nombre
                const name = c.Name ? c.Name.toLowerCase() : '';

                // devuelve los valores que coincidan con la busqueda
                return name.includes(this.busqueda);
            });
        } else {
            // Si el buscador se vacía, restauramos todo desde la copia
            this.listaContactos = this.contactosCopia;
        }
    }
}


