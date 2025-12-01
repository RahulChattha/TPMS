import mongoose from "mongoose";
export const connectDb = async() => { 
    
    try{
      const {connection}= await mongoose.connect(process.env.MONGO_DB_URL,{
            dbname: "TPMS",
        });
        //console.log("db_connected...");
        //console.log(connection.host); 
    
    }
    
    catch(error){
       console.log("failed to connect...");
       // console.log(error);

    }
};