#import <Foundation/Foundation.h>
#import <Speech/Speech.h>
#import <unistd.h>

// Only the plugin-owned temporary directory is used for audio and results.
static NSString *destination;
static SFSpeechRecognitionTask *task;
static SFSpeechRecognizer *recognizer;
static void finish(NSString *key, NSString *value) {
    NSData *data = [NSJSONSerialization dataWithJSONObject:@{key:value ?: @""} options:0 error:nil];
    [data writeToFile:destination atomically:YES];
    exit(0);
}
int main(int argc, char **argv) {
    @autoreleasepool {
        if (argc != 3) return 2;
        NSString *folder = [NSString stringWithUTF8String:argv[1]];
        destination = [folder stringByAppendingPathComponent:@"result.json"];
        NSString *locale = [NSString stringWithUTF8String:argv[2]];
        NSURL *audio = [NSURL fileURLWithPath:[folder stringByAppendingPathComponent:@"audio.wav"]];
        recognizer = [[SFSpeechRecognizer alloc] initWithLocale:[NSLocale localeWithLocaleIdentifier:locale]];
        if (!recognizer || !recognizer.supportsOnDeviceRecognition) finish(@"error", @"offline");
        [SFSpeechRecognizer requestAuthorization:^(SFSpeechRecognizerAuthorizationStatus status){
            dispatch_async(dispatch_get_main_queue(), ^{
                if (status != SFSpeechRecognizerAuthorizationStatusAuthorized) finish(@"error", @"permission");
                SFSpeechURLRecognitionRequest *request = [[SFSpeechURLRecognitionRequest alloc] initWithURL:audio];
                request.requiresOnDeviceRecognition = YES;
                request.shouldReportPartialResults = NO;
                task = [recognizer recognitionTaskWithRequest:request resultHandler:^(SFSpeechRecognitionResult *result, NSError *error) {
                    if (result.isFinal) finish(@"text", result.bestTranscription.formattedString);
                    if (error) finish(@"error", error.localizedDescription);
                }];
            });
        }];
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 100*NSEC_PER_SEC),dispatch_get_main_queue(),^{finish(@"error",@"timeout");});
        dispatch_main();
    }
}
