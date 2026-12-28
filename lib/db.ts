import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI

if(!MONGODB_URI){
    throw new Error("Please define Mongo URI");
}

const connectDB = async() =>{
    try {
        await mongoose.connect(MONGODB_URI)
        console.log("Database Connect Succesfully")
    } catch (error) {
        console.error("MongoDB Connection Error:", error);
        throw error;
    }
}

export default connectDB