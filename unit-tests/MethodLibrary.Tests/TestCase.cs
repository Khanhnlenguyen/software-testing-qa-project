using System.Reflection;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace MethodLibrary.Tests;

/// <summary>
/// Một dòng trong tệp CSV: Id, các tham số, Expected, Defect, Technique.
/// Expected luôn là kết quả theo đặc tả, kể cả khi thư viện hiện trả về sai.
/// </summary>
public sealed record TestCase(string Id, string[] Args, string Expected, string Defect, string Technique)
{
    public bool HasKnownDefect => Defect.Length > 0;

    public int Int(int index) => int.Parse(Args[index]);

    public long Long(int index) => long.Parse(Args[index]);

    /// <summary>EMPTY là chuỗi rỗng, NULL là tham chiếu null.</summary>
    public string? Text(int index) => Args[index] switch
    {
        "EMPTY" => "",
        "NULL" => null,
        var text => text,
    };

    /// <summary>Mảng số nguyên viết dạng 5|2|8|1.</summary>
    public int[] Ints(int index) =>
        Args[index] == "EMPTY" ? [] : Array.ConvertAll(Args[index].Split('|'), int.Parse);

    public static IEnumerable<object[]> Load(string function)
    {
        var file = Path.Combine(AppContext.BaseDirectory, "Data", $"{function}.csv");
        foreach (var line in File.ReadLines(file).Skip(1).Where(line => line.Length > 0))
        {
            var cells = line.Split(',');
            yield return [new TestCase(cells[0], cells[1..^3], cells[^3], cells[^2], cells[^1])];
        }
    }

    public static string DisplayName(MethodInfo method, object[] data)
    {
        var test = (TestCase)data[0];
        var defect = test.HasKnownDefect ? $" [{test.Defect}]" : "";
        return $"{test.Id} {method.Name}({string.Join(", ", test.Args)}) = {test.Expected}{defect}";
    }
}

public static class Spec
{
    /// <summary>
    /// So kết quả thật với đặc tả. Với ca gắn mã lỗi, test yêu cầu lỗi vẫn còn tái hiện,
    /// để khi thư viện được sửa thì test báo ngay và nhãn lỗi được gỡ.
    /// </summary>
    public static void Verify(TestCase test, Func<string> act)
    {
        string actual;
        try
        {
            actual = act();
        }
        catch (Exception exception) when (exception is not UnitTestAssertException)
        {
            actual = $"throws {exception.GetType().Name}";
        }

        var expected = test.Expected == "EMPTY" ? "" : test.Expected;
        var matches = expected == "throws Exception"
            ? actual.StartsWith("throws ")
            : actual == expected;

        if (test.HasKnownDefect)
            Assert.IsFalse(matches, $"{test.Defect} không còn tái hiện ở {test.Id}. Hãy xóa mã lỗi khỏi tệp CSV.");
        else
            Assert.IsTrue(matches, $"{test.Id}: mong đợi \"{expected}\", nhận được \"{actual}\".");
    }
}
